import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { AiServiceUnavailableError, interpretCatalogQuery } from './server/ai.ts';
import { store, type LibraryDatabaseSnapshot } from './server/store.ts';
import type { CoverKey, UserRole, UserSession } from './src/types.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface AuthenticatedRequest extends Request {
  user?: UserSession;
}

function signToken(userId: string): string {
  const payload = Buffer.from(JSON.stringify({ uid: userId, iat: Date.now() })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as { uid?: string };
    return decoded.uid ?? null;
  } catch {
    return null;
  }
}

function toUserSession(userId: string): UserSession | null {
  const user = store.findUserById(userId);
  if (!user) return null;
  const member = user.memberId ? store.members.find((m) => m.id === user.memberId) : undefined;
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    memberId: user.memberId,
    memberCode: member?.memberCode,
    classOrDept: member?.classOrDept,
  };
}

function attachUser(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const userId = verifyToken(token);
    if (userId) {
      const session = toUserSession(userId);
      if (session) req.user = session;
    }
  }
  next();
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    res.status(401).json({ error: 'Autentikasi diperlukan. Silakan masuk terlebih dahulu.' });
    return;
  }
  next();
}

function requireRole(allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      res.status(401).json({ error: 'Autentikasi diperlukan.' });
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        error: 'Akses ditolak. Peran Anda tidak memiliki izin untuk operasi ini.',
      });
      return;
    }
    next();
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));
  app.use(attachUser);

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'perpustakaan-digital-api' });
  });

  // Auth endpoints
  app.post('/api/auth/login', async (req: Request, res: Response) => {
    const { email, password } = req.body as { email?: string; password?: string };
    if (!email || !password) {
      res.status(400).json({ error: 'Email dan kata sandi wajib diisi.' });
      return;
    }
    const user = store.findUserByEmail(email);
    if (!user) {
      res.status(401).json({ error: 'Email atau kata sandi tidak valid.' });
      return;
    }
    const matched = await bcrypt.compare(password, user.passwordHash);
    if (!matched) {
      res.status(401).json({ error: 'Email atau kata sandi tidak valid.' });
      return;
    }
    const session = toUserSession(user.id);
    if (!session) {
      res.status(500).json({ error: 'Gagal memuat profil pengguna.' });
      return;
    }
    const token = signToken(user.id);
    res.json({ token, user: session });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ user: req.user });
  });

  app.post('/api/auth/logout', (_req, res) => {
    res.json({ ok: true });
  });

  // Public catalog endpoints
  app.get('/api/categories', (_req, res) => {
    res.json({ categories: store.categories });
  });

  app.get('/api/catalog', (req: Request, res: Response) => {
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    const categoryId = typeof req.query.categoryId === 'string' ? req.query.categoryId : undefined;
    const availability =
      req.query.availability === 'available' || req.query.availability === 'unavailable'
        ? req.query.availability
        : 'all';
    const sort =
      req.query.sort === 'newest' ||
      req.query.sort === 'title_asc' ||
      req.query.sort === 'title_desc' ||
      req.query.sort === 'popular'
        ? req.query.sort
        : 'popular';

    const books = store.searchCatalog({ q, categoryId, availability, sort });
    res.json({ books, total: books.length });
  });

  app.get('/api/catalog/:id', (req: Request, res: Response) => {
    const detail = store.getBookDetail(String(req.params.id));
    if (!detail) {
      res.status(404).json({ error: 'Judul buku tidak ditemukan di katalog.' });
      return;
    }
    res.json({ book: detail });
  });

  // AI-assisted natural language catalog search (verified through backend catalog)
  app.post('/api/ai/search', async (req: Request, res: Response) => {
    const { query } = req.body as { query?: string };
    const cleanQuery = (query ?? '').trim();
    if (!cleanQuery || cleanQuery.length < 2) {
      res.status(400).json({ error: 'Masukkan pertanyaan pencarian minimal 2 karakter.' });
      return;
    }

    try {
      const intent = await interpretCatalogQuery(cleanQuery, store.categories);
      let results = store.searchCatalog({
        q: intent.keywords,
        categoryId: intent.categoryId ?? 'all',
        availability: intent.onlyAvailable ? 'available' : 'all',
        sort: intent.sortBy,
      });

      // If strict keyword + category intersection yields zero, relax keywords within category
      if (results.length === 0 && intent.categoryId && intent.keywords) {
        results = store.searchCatalog({
          categoryId: intent.categoryId,
          availability: intent.onlyAvailable ? 'available' : 'all',
          sort: intent.sortBy,
        });
      }

      const categoryName = intent.categoryId
        ? store.categories.find((c) => c.id === intent.categoryId)?.name ?? null
        : null;

      res.json({
        interpretedFilters: {
          ...intent,
          categoryName,
        },
        results,
        verifiedByBackend: true,
      });
    } catch (err) {
      if (err instanceof AiServiceUnavailableError) {
        res.status(err.statusCode).json({
          error: err.message,
          fallbackAvailable: true,
          fallbackQuery: cleanQuery,
        });
        return;
      }
      res.status(500).json({
        error: 'Terjadi kesalahan saat memproses pencarian AI.',
        fallbackAvailable: true,
        fallbackQuery: cleanQuery,
      });
    }
  });

  // Member personal loan history (siswa/guru can only view their own records)
  app.get('/api/my-loans', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    if (!req.user?.memberId) {
      res.json({ loans: [] });
      return;
    }
    const loans = store.getEnrichedLoans(req.user.memberId);
    res.json({ loans });
  });

  // Staff-protected catalog management (admin & petugas)
  app.post('/api/books', requireRole(['admin', 'petugas']), (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as {
      title?: string;
      author?: string;
      isbn?: string;
      callNumber?: string;
      publisher?: string;
      publishYear?: number;
      pages?: number;
      categoryId?: string;
      synopsis?: string;
      coverKey?: CoverKey;
      initialCopies?: number;
      shelfLocation?: string;
    };

    if (!body.title?.trim() || !body.author?.trim() || !body.isbn?.trim() || !body.categoryId) {
      res.status(400).json({ error: 'Judul, penulis, ISBN, dan kategori wajib diisi.' });
      return;
    }
    const categoryExists = store.categories.some((c) => c.id === body.categoryId);
    if (!categoryExists) {
      res.status(400).json({ error: 'Kategori tidak valid.' });
      return;
    }

    const newBookId = `book-${Date.now()}`;
    const validCoverKeys: CoverKey[] = ['fiction', 'science', 'history', 'computing'];
    const coverKey: CoverKey = validCoverKeys.includes(body.coverKey as CoverKey)
      ? (body.coverKey as CoverKey)
      : 'fiction';

    const newBook = {
      id: newBookId,
      title: body.title.trim(),
      author: body.author.trim(),
      isbn: body.isbn.trim(),
      callNumber: body.callNumber?.trim() || `000.${store.books.length + 1} NEW`,
      publisher: body.publisher?.trim() || 'Pustaka Sekolah',
      publishYear: Number(body.publishYear) || 2026,
      pages: Number(body.pages) || 200,
      language: 'Indonesia',
      categoryId: body.categoryId,
      synopsis:
        body.synopsis?.trim() || 'Koleksi baru perpustakaan sekolah yang siap dipinjam oleh anggota.',
      coverKey,
      totalLoansCount: 0,
      createdAt: new Date().toISOString(),
    };

    store.books.unshift(newBook);

    const copyCount = Math.min(Math.max(Number(body.initialCopies) || 1, 1), 10);
    const shelf = body.shelfLocation?.trim() || 'Rak Koleksi Baru';
    for (let i = 1; i <= copyCount; i++) {
      store.bookCopies.push({
        id: `copy-${Date.now()}-${i}`,
        bookId: newBookId,
        copyCode: `EX-${String(store.bookCopies.length + 1).padStart(4, '0')}-${String.fromCharCode(64 + i)}`,
        shelfLocation: shelf,
        condition: 'Baik',
        status: 'available',
      });
    }

    store.addAudit({
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: 'TAMBAH_BUKU',
      targetType: 'book',
      targetSummary: `${newBook.title} (${copyCount} eksemplar ditambahkan)`,
    });

    res.status(201).json({ book: store.enrichBook(newBook, true) });
  });

  app.post(
    '/api/books/:id/copies',
    requireRole(['admin', 'petugas']),
    (req: AuthenticatedRequest, res: Response) => {
      const book = store.books.find((b) => b.id === req.params.id);
      if (!book) {
        res.status(404).json({ error: 'Buku tidak ditemukan.' });
        return;
      }
      const { shelfLocation, condition } = req.body as {
        shelfLocation?: string;
        condition?: 'Baik' | 'Cukup' | 'Perbaikan';
      };
      const copyCondition: 'Baik' | 'Cukup' | 'Perbaikan' =
        condition === 'Cukup' || condition === 'Perbaikan' ? condition : 'Baik';
      const newCopy = {
        id: `copy-${Date.now()}`,
        bookId: book.id,
        copyCode: `EX-${String(store.bookCopies.length + 101).padStart(4, '0')}`,
        shelfLocation: shelfLocation?.trim() || 'Rak Utama',
        condition: copyCondition,
        status: copyCondition === 'Perbaikan' ? ('maintenance' as const) : ('available' as const),
      };
      store.bookCopies.push(newCopy);
      store.addAudit({
        actorName: req.user!.fullName,
        actorRole: req.user!.role,
        action: 'TAMBAH_EKSEMPLAR',
        targetType: 'copy',
        targetSummary: `${newCopy.copyCode} untuk ${book.title}`,
      });
      res.status(201).json({ copy: newCopy, book: store.enrichBook(book, true) });
    }
  );

  // Staff-protected members management
  app.get('/api/members', requireRole(['admin', 'petugas']), (_req, res) => {
    res.json({ members: store.getMembersWithStats() });
  });

  app.post('/api/members', requireRole(['admin', 'petugas']), (req: AuthenticatedRequest, res: Response) => {
    const { fullName, memberType, classOrDept, email } = req.body as {
      fullName?: string;
      memberType?: 'siswa' | 'guru';
      classOrDept?: string;
      email?: string;
    };

    if (!fullName?.trim() || !classOrDept?.trim() || !email?.trim()) {
      res.status(400).json({ error: 'Nama lengkap, kelas/bagian, dan email wajib diisi.' });
      return;
    }

    const type: 'siswa' | 'guru' = memberType === 'guru' ? 'guru' : 'siswa';
    const prefix = type === 'guru' ? 'GRU' : 'SIS';
    const code = `${prefix}-2026-${String(store.members.length + 10).padStart(3, '0')}`;
    const newMember = {
      id: `mem-${Date.now()}`,
      memberCode: code,
      fullName: fullName.trim(),
      memberType: type,
      classOrDept: classOrDept.trim(),
      email: email.trim().toLowerCase(),
      status: 'active' as const,
    };

    store.members.push(newMember);
    store.addAudit({
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: 'TAMBAH_ANGGOTA',
      targetType: 'member',
      targetSummary: `${newMember.memberCode} · ${newMember.fullName} (${newMember.classOrDept})`,
    });

    res.status(201).json({ member: newMember });
  });

  // Staff-protected circulation endpoints
  app.get('/api/loans', requireRole(['admin', 'petugas']), (_req, res) => {
    res.json({ loans: store.getEnrichedLoans() });
  });

  app.post('/api/loans', requireRole(['admin', 'petugas']), (req: AuthenticatedRequest, res: Response) => {
    const { memberId, bookId, copyId, dueDays, notes } = req.body as {
      memberId?: string;
      bookId?: string;
      copyId?: string;
      dueDays?: number;
      notes?: string;
    };

    if (!memberId || !bookId) {
      res.status(400).json({ error: 'Anggota dan judul buku wajib dipilih.' });
      return;
    }

    const member = store.members.find((m) => m.id === memberId);
    if (!member || member.status !== 'active') {
      res.status(400).json({ error: 'Anggota tidak ditemukan atau sedang nonaktif.' });
      return;
    }

    const book = store.books.find((b) => b.id === bookId);
    if (!book) {
      res.status(404).json({ error: 'Judul buku tidak ditemukan.' });
      return;
    }

    const availableCopy = copyId
      ? store.bookCopies.find((c) => c.id === copyId && c.bookId === bookId && c.status === 'available')
      : store.bookCopies.find((c) => c.bookId === bookId && c.status === 'available');

    if (!availableCopy) {
      res.status(409).json({
        error: 'Tidak ada eksemplar tersedia untuk buku ini. Stok eksemplar sedang kosong.',
      });
      return;
    }

    const today = new Date();
    const loanDate = today.toISOString().slice(0, 10);
    const days = Math.min(Math.max(Number(dueDays) || 7, 1), 30);
    const due = new Date(today.getTime() + days * 86400000).toISOString().slice(0, 10);

    availableCopy.status = 'borrowed';
    book.totalLoansCount += 1;

    const newLoan = {
      id: `loan-${Date.now()}`,
      loanCode: `PJM-2026-${String(store.loans.length + 101).padStart(4, '0')}`,
      memberId: member.id,
      bookId: book.id,
      bookCopyId: availableCopy.id,
      issuedByName: req.user!.fullName,
      loanDate,
      dueDate: due,
      returnDate: null,
      status: 'active' as const,
      notes: notes?.trim() || undefined,
    };

    store.loans.unshift(newLoan);
    store.addAudit({
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: 'CATAT_PEMINJAMAN',
      targetType: 'loan',
      targetSummary: `${newLoan.loanCode} · ${book.title} (${availableCopy.copyCode}) untuk ${member.fullName}`,
    });

    const enriched = store.getEnrichedLoans().find((l) => l.id === newLoan.id);
    res.status(201).json({ loan: enriched });
  });

  app.post(
    '/api/loans/:id/return',
    requireRole(['admin', 'petugas']),
    (req: AuthenticatedRequest, res: Response) => {
      const loan = store.loans.find((l) => l.id === req.params.id);
      if (!loan) {
        res.status(404).json({ error: 'Data transaksi peminjaman tidak ditemukan.' });
        return;
      }
      if (loan.status === 'returned') {
        res.status(409).json({ error: 'Buku pada transaksi ini sudah dikembalikan sebelumnya.' });
        return;
      }

      loan.status = 'returned';
      loan.returnDate = new Date().toISOString().slice(0, 10);

      const copy = store.bookCopies.find((c) => c.id === loan.bookCopyId);
      if (copy) {
        copy.status = 'available';
      }

      const book = store.books.find((b) => b.id === loan.bookId);
      const member = store.members.find((m) => m.id === loan.memberId);
      store.addAudit({
        actorName: req.user!.fullName,
        actorRole: req.user!.role,
        action: 'CATAT_PENGEMBALIAN',
        targetType: 'loan',
        targetSummary: `${loan.loanCode} · ${book?.title ?? loan.bookId} (${copy?.copyCode ?? '-'}) dikembalikan oleh ${member?.fullName ?? '-'}`,
      });

      const enriched = store.getEnrichedLoans().find((l) => l.id === loan.id);
      res.json({ loan: enriched });
    }
  );

  // Reports & Audit Logs (admin & petugas)
  app.get('/api/reports/summary', requireRole(['admin', 'petugas']), (_req, res) => {
    res.json({ report: store.getSummaryReport() });
  });

  app.get('/api/audit-logs', requireRole(['admin', 'petugas']), (_req, res) => {
    res.json({ logs: store.auditLogs.slice(0, 50) });
  });

  // Admin-only backup & restore (MVP criterion in docs/requirements/initial-requirements.md)
  app.get('/api/backup/export', requireRole(['admin']), (req: AuthenticatedRequest, res: Response) => {
    const snapshot = store.exportSnapshot();
    store.addAudit({
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: 'EKSPOR_CADANGAN',
      targetType: 'backup',
      targetSummary: `Ekspor snapshot JSON (${snapshot.books.length} judul, ${snapshot.loans.length} transaksi)`,
    });
    res.json({ snapshot });
  });

  app.post('/api/backup/restore', requireRole(['admin']), (req: AuthenticatedRequest, res: Response) => {
    const { snapshot } = req.body as { snapshot?: LibraryDatabaseSnapshot };
    if (
      !snapshot ||
      !Array.isArray(snapshot.books) ||
      !Array.isArray(snapshot.bookCopies) ||
      !Array.isArray(snapshot.categories) ||
      !Array.isArray(snapshot.members) ||
      !Array.isArray(snapshot.loans)
    ) {
      res.status(400).json({ error: 'Format file cadangan JSON tidak valid.' });
      return;
    }
    store.restoreSnapshot(snapshot, req.user!.fullName, req.user!.role);
    res.json({
      ok: true,
      restoredCounts: {
        books: store.books.length,
        copies: store.bookCopies.length,
        members: store.members.length,
        loans: store.loans.length,
      },
    });
  });

  // Vite dev middleware or production static serving
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Perpustakaan Digital server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
