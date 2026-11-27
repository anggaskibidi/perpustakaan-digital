import bcrypt from 'bcryptjs';
import type {
  AuditLogEntry,
  Book,
  BookCopy,
  BookWithAvailability,
  Category,
  LibrarySummaryReport,
  LoanRecord,
  Member,
  UserRole,
} from '../src/types.ts';

export interface StoredUser {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  role: UserRole;
  memberId?: string;
}

export interface LibraryDatabaseSnapshot {
  version: string;
  exportedAt: string;
  categories: Category[];
  books: Book[];
  bookCopies: BookCopy[];
  members: Member[];
  loans: Array<{
    id: string;
    loanCode: string;
    memberId: string;
    bookId: string;
    bookCopyId: string;
    issuedByName: string;
    loanDate: string;
    dueDate: string;
    returnDate: string | null;
    status: 'active' | 'returned' | 'overdue';
    notes?: string;
  }>;
  auditLogs: AuditLogEntry[];
}

function hashSync(password: string): string {
  return bcrypt.hashSync(password, 10);
}

const initialUsers: StoredUser[] = [
  {
    id: 'usr-admin-1',
    email: 'admin@sekolah.sch.id',
    passwordHash: hashSync('admin123'),
    fullName: 'Raka Pratama',
    role: 'admin',
  },
  {
    id: 'usr-petugas-1',
    email: 'petugas@sekolah.sch.id',
    passwordHash: hashSync('petugas123'),
    fullName: 'Sari Wulandari',
    role: 'petugas',
  },
  {
    id: 'usr-guru-1',
    email: 'guru@sekolah.sch.id',
    passwordHash: hashSync('guru123'),
    fullName: 'Budi Santoso, M.Pd.',
    role: 'guru',
    memberId: 'mem-guru-1',
  },
  {
    id: 'usr-siswa-1',
    email: 'siswa@sekolah.sch.id',
    passwordHash: hashSync('siswa123'),
    fullName: 'Nadia Kusuma',
    role: 'siswa',
    memberId: 'mem-siswa-1',
  },
];

const initialCategories: Category[] = [
  {
    id: 'cat-sastra',
    slug: 'sastra-fiksi',
    name: 'Sastra & Fiksi',
    description: 'Karya sastra Indonesia, fiksi remaja, antologi cerpen, dan roman klasik.',
  },
  {
    id: 'cat-sains',
    slug: 'sains-alam',
    name: 'Sains & Alam',
    description: 'Fisika, astronomi, biologi, kimia, dan metode ilmiah.',
  },
  {
    id: 'cat-sejarah',
    slug: 'sejarah-budaya',
    name: 'Sejarah & Budaya',
    description: 'Sejarah Nusantara, kajian peradaban maritim, dan antropologi.',
  },
  {
    id: 'cat-komputasi',
    slug: 'teknologi-matematika',
    name: 'Teknologi & Matematika',
    description: 'Algoritma, pemrograman, logika matematika, dan sistem digital.',
  },
];

const initialBooks: Book[] = [
  {
    id: 'book-1',
    title: 'Jejak Rempah di Pesisir Timur',
    author: 'Larasati Mahardika',
    isbn: '978-602-481-102-4',
    callNumber: '959.8 MAH j',
    publisher: 'Pustaka Nusantara',
    publishYear: 2024,
    pages: 312,
    language: 'Indonesia',
    categoryId: 'cat-sejarah',
    synopsis:
      'Penelusuran arsip pelayaran niaga abad ke-16 hingga ke-18 yang membentuk jaringan pelabuhan, bahasa, dan pertukaran budaya di kepulauan timur.',
    coverKey: 'history',
    totalLoansCount: 42,
    createdAt: '2026-01-12T08:00:00Z',
  },
  {
    id: 'book-2',
    title: 'Pengantar Astrofisika & Gerak Benda Langit',
    author: 'Dr. Hendra Wijaya',
    isbn: '978-623-219-045-1',
    callNumber: '523.01 WIJ p',
    publisher: 'Balai Sains Edukasi',
    publishYear: 2025,
    pages: 276,
    language: 'Indonesia',
    categoryId: 'cat-sains',
    synopsis:
      'Buku pendamping tingkat SMA yang membahas hukum Kepler, spektroskopi bintang, evolusi tata surya, serta pengamatan langit malam menggunakan teleskop sekolah.',
    coverKey: 'science',
    totalLoansCount: 38,
    createdAt: '2026-02-03T09:30:00Z',
  },
  {
    id: 'book-3',
    title: 'Struktur Data & Logika Pemecahan Masalah',
    author: 'Bagus Setiawan',
    isbn: '978-602-591-880-3',
    callNumber: '005.1 SET s',
    publisher: 'Akademika Informatika',
    publishYear: 2025,
    pages: 348,
    language: 'Indonesia',
    categoryId: 'cat-komputasi',
    synopsis:
      'Panduan terstruktur mengenai pohon keputusan, graf, kompleksitas waktu, dan perancangan algoritma yang dilengkapi studi kasus olimpiade informatika.',
    coverKey: 'computing',
    totalLoansCount: 54,
    createdAt: '2026-03-14T10:15:00Z',
  },
  {
    id: 'book-4',
    title: 'Senja di Dermaga Karang',
    author: 'Dian Pramesti',
    isbn: '978-602-039-412-9',
    callNumber: '899.221 PRA s',
    publisher: 'Lentera Kata',
    publishYear: 2023,
    pages: 244,
    language: 'Indonesia',
    categoryId: 'cat-sastra',
    synopsis:
      'Novel tentang seorang pelajar di kota pesisir yang mendokumentasikan kisah para pembuat perahu tradisional sebelum dermaga lama direnovasi.',
    coverKey: 'fiction',
    totalLoansCount: 61,
    createdAt: '2025-11-20T07:45:00Z',
  },
  {
    id: 'book-5',
    title: 'Matematika Diskrit untuk Pemula',
    author: 'Prof. Ratna Hidayati',
    isbn: '978-623-104-311-6',
    callNumber: '511.1 HID m',
    publisher: 'Penerbit Cendekia',
    publishYear: 2024,
    pages: 290,
    language: 'Indonesia',
    categoryId: 'cat-komputasi',
    synopsis:
      'Membahas logika proposisional, kombinatorika, induksi matematika, dan relasi rekurensi dengan contoh soal bertahap untuk siswa dan guru.',
    coverKey: 'computing',
    totalLoansCount: 29,
    createdAt: '2026-04-02T11:00:00Z',
  },
  {
    id: 'book-6',
    title: 'Ekologi Hutan Hujan Tropis',
    author: 'Ir. Kemal Syahputra',
    isbn: '978-602-774-521-0',
    callNumber: '577.34 SYA e',
    publisher: 'Balai Sains Edukasi',
    publishYear: 2022,
    pages: 218,
    language: 'Indonesia',
    categoryId: 'cat-sains',
    synopsis:
      'Kajian keanekaragaman hayati kanopi hutan tropis, siklus karbon, serta strategi konservasi berbasis masyarakat di Indonesia.',
    coverKey: 'science',
    totalLoansCount: 19,
    createdAt: '2025-09-10T08:20:00Z',
  },
  {
    id: 'book-7',
    title: 'Arsip Aksara & Naskah Kuno',
    author: 'Drs. Wahyu Kartiko',
    isbn: '978-602-881-204-7',
    callNumber: '091.959 KAR a',
    publisher: 'Pustaka Nusantara',
    publishYear: 2024,
    pages: 264,
    language: 'Indonesia',
    categoryId: 'cat-sejarah',
    synopsis:
      'Pengenalan metode preservasi naskah lontar dan kertas daluang serta sejarah perkembangan aksara daerah di Nusantara.',
    coverKey: 'history',
    totalLoansCount: 15,
    createdAt: '2026-05-08T09:00:00Z',
  },
  {
    id: 'book-8',
    title: 'Kumpulan Cerpen Kota Hujan',
    author: 'Fajar Nugroho',
    isbn: '978-623-440-198-2',
    callNumber: '899.221 NUG k',
    publisher: 'Lentera Kata',
    publishYear: 2026,
    pages: 196,
    language: 'Indonesia',
    categoryId: 'cat-sastra',
    synopsis:
      'Dua belas cerita pendek tentang kehidupan ruang kelas, persahabatan di perpustakaan tua, dan perjalanan pulang saat musim penghujan.',
    coverKey: 'fiction',
    totalLoansCount: 24,
    createdAt: '2026-08-19T13:10:00Z',
  },
];

const initialBookCopies: BookCopy[] = [
  { id: 'copy-1-1', bookId: 'book-1', copyCode: 'EX-0101-A', shelfLocation: 'Rak Sejarah B2', condition: 'Baik', status: 'available' },
  { id: 'copy-1-2', bookId: 'book-1', copyCode: 'EX-0101-B', shelfLocation: 'Rak Sejarah B2', condition: 'Baik', status: 'borrowed' },
  { id: 'copy-1-3', bookId: 'book-1', copyCode: 'EX-0101-C', shelfLocation: 'Rak Sejarah B2', condition: 'Cukup', status: 'available' },

  { id: 'copy-2-1', bookId: 'book-2', copyCode: 'EX-0204-A', shelfLocation: 'Rak Sains A1', condition: 'Baik', status: 'available' },
  { id: 'copy-2-2', bookId: 'book-2', copyCode: 'EX-0204-B', shelfLocation: 'Rak Sains A1', condition: 'Baik', status: 'borrowed' },

  { id: 'copy-3-1', bookId: 'book-3', copyCode: 'EX-0309-A', shelfLocation: 'Rak Teknologi C3', condition: 'Baik', status: 'borrowed' },
  { id: 'copy-3-2', bookId: 'book-3', copyCode: 'EX-0309-B', shelfLocation: 'Rak Teknologi C3', condition: 'Baik', status: 'borrowed' },
  { id: 'copy-3-3', bookId: 'book-3', copyCode: 'EX-0309-C', shelfLocation: 'Rak Teknologi C3', condition: 'Baik', status: 'available' },

  { id: 'copy-4-1', bookId: 'book-4', copyCode: 'EX-0412-A', shelfLocation: 'Rak Sastra D1', condition: 'Baik', status: 'borrowed' },
  { id: 'copy-4-2', bookId: 'book-4', copyCode: 'EX-0412-B', shelfLocation: 'Rak Sastra D1', condition: 'Cukup', status: 'maintenance' },

  { id: 'copy-5-1', bookId: 'book-5', copyCode: 'EX-0502-A', shelfLocation: 'Rak Teknologi C1', condition: 'Baik', status: 'available' },
  { id: 'copy-5-2', bookId: 'book-5', copyCode: 'EX-0502-B', shelfLocation: 'Rak Teknologi C1', condition: 'Baik', status: 'available' },

  { id: 'copy-6-1', bookId: 'book-6', copyCode: 'EX-0618-A', shelfLocation: 'Rak Sains A3', condition: 'Baik', status: 'available' },

  { id: 'copy-7-1', bookId: 'book-7', copyCode: 'EX-0703-A', shelfLocation: 'Rak Sejarah B4', condition: 'Baik', status: 'available' },
  { id: 'copy-7-2', bookId: 'book-7', copyCode: 'EX-0703-B', shelfLocation: 'Rak Sejarah B4', condition: 'Baik', status: 'available' },

  { id: 'copy-8-1', bookId: 'book-8', copyCode: 'EX-0815-A', shelfLocation: 'Rak Sastra D2', condition: 'Baik', status: 'available' },
  { id: 'copy-8-2', bookId: 'book-8', copyCode: 'EX-0815-B', shelfLocation: 'Rak Sastra D2', condition: 'Baik', status: 'available' },
];

const initialMembers: Member[] = [
  {
    id: 'mem-siswa-1',
    userId: 'usr-siswa-1',
    memberCode: 'SIS-2026-001',
    fullName: 'Nadia Kusuma',
    memberType: 'siswa',
    classOrDept: 'XI IPA 2',
    email: 'siswa@sekolah.sch.id',
    status: 'active',
  },
  {
    id: 'mem-siswa-2',
    memberCode: 'SIS-2026-014',
    fullName: 'Dimas Aditya',
    memberType: 'siswa',
    classOrDept: 'X IPS 1',
    email: 'dimas.dummy@example.sch.id',
    status: 'active',
  },
  {
    id: 'mem-siswa-3',
    memberCode: 'SIS-2026-028',
    fullName: 'Aulia Rahmawati',
    memberType: 'siswa',
    classOrDept: 'XII Bahasa',
    email: 'aulia.dummy@example.sch.id',
    status: 'active',
  },
  {
    id: 'mem-guru-1',
    userId: 'usr-guru-1',
    memberCode: 'GRU-2026-003',
    fullName: 'Budi Santoso, M.Pd.',
    memberType: 'guru',
    classOrDept: 'Fisika & Astronomi',
    email: 'guru@sekolah.sch.id',
    status: 'active',
  },
];

const initialLoans: LibraryDatabaseSnapshot['loans'] = [
  {
    id: 'loan-1',
    loanCode: 'PJM-2026-0101',
    memberId: 'mem-siswa-1',
    bookId: 'book-1',
    bookCopyId: 'copy-1-2',
    issuedByName: 'Sari Wulandari',
    loanDate: '2026-11-22',
    dueDate: '2026-11-29',
    returnDate: null,
    status: 'active',
    notes: 'Tugas sejarah maritim',
  },
  {
    id: 'loan-2',
    loanCode: 'PJM-2026-0102',
    memberId: 'mem-guru-1',
    bookId: 'book-2',
    bookCopyId: 'copy-2-2',
    issuedByName: 'Sari Wulandari',
    loanDate: '2026-11-18',
    dueDate: '2026-12-02',
    returnDate: null,
    status: 'active',
    notes: 'Referensi praktikum klub astronomi',
  },
  {
    id: 'loan-3',
    loanCode: 'PJM-2026-0103',
    memberId: 'mem-siswa-2',
    bookId: 'book-3',
    bookCopyId: 'copy-3-1',
    issuedByName: 'Sari Wulandari',
    loanDate: '2026-11-10',
    dueDate: '2026-11-17',
    returnDate: null,
    status: 'overdue',
    notes: 'Persiapan OSN Informatika',
  },
  {
    id: 'loan-4',
    loanCode: 'PJM-2026-0104',
    memberId: 'mem-siswa-3',
    bookId: 'book-4',
    bookCopyId: 'copy-4-1',
    issuedByName: 'Sari Wulandari',
    loanDate: '2026-11-24',
    dueDate: '2026-12-01',
    returnDate: null,
    status: 'active',
  },
  {
    id: 'loan-5',
    loanCode: 'PJM-2026-0105',
    memberId: 'mem-siswa-1',
    bookId: 'book-3',
    bookCopyId: 'copy-3-2',
    issuedByName: 'Raka Pratama',
    loanDate: '2026-11-21',
    dueDate: '2026-11-28',
    returnDate: null,
    status: 'active',
  },
  {
    id: 'loan-6',
    loanCode: 'PJM-2026-0094',
    memberId: 'mem-siswa-2',
    bookId: 'book-5',
    bookCopyId: 'copy-5-1',
    issuedByName: 'Sari Wulandari',
    loanDate: '2026-11-01',
    dueDate: '2026-11-08',
    returnDate: '2026-11-07',
    status: 'returned',
  },
];

const initialAuditLogs: AuditLogEntry[] = [
  {
    id: 'log-1',
    timestamp: '2026-11-24T09:15:00Z',
    actorName: 'Sari Wulandari',
    actorRole: 'petugas',
    action: 'CATAT_PEMINJAMAN',
    targetType: 'loan',
    targetSummary: 'PJM-2026-0104 · Senja di Dermaga Karang (EX-0412-A) untuk Aulia Rahmawati',
  },
  {
    id: 'log-2',
    timestamp: '2026-11-22T10:40:00Z',
    actorName: 'Sari Wulandari',
    actorRole: 'petugas',
    action: 'CATAT_PEMINJAMAN',
    targetType: 'loan',
    targetSummary: 'PJM-2026-0101 · Jejak Rempah di Pesisir Timur (EX-0101-B) untuk Nadia Kusuma',
  },
  {
    id: 'log-3',
    timestamp: '2026-11-19T14:20:00Z',
    actorName: 'Raka Pratama',
    actorRole: 'admin',
    action: 'PERBARUI_EKSEMPLAR',
    targetType: 'copy',
    targetSummary: 'EX-0412-B ditandai sedang perbaikan sampul',
  },
];

class LibraryStore {
  users: StoredUser[] = [...initialUsers];
  categories: Category[] = structuredClone(initialCategories);
  books: Book[] = structuredClone(initialBooks);
  bookCopies: BookCopy[] = structuredClone(initialBookCopies);
  members: Member[] = structuredClone(initialMembers);
  loans: LibraryDatabaseSnapshot['loans'] = structuredClone(initialLoans);
  auditLogs: AuditLogEntry[] = structuredClone(initialAuditLogs);

  findUserByEmail(email: string): StoredUser | undefined {
    return this.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  }

  findUserById(id: string): StoredUser | undefined {
    return this.users.find((u) => u.id === id);
  }

  enrichBook(book: Book, includeCopies = false): BookWithAvailability {
    const category = this.categories.find((c) => c.id === book.categoryId);
    const copies = this.bookCopies.filter((c) => c.bookId === book.id);
    const availableCopies = copies.filter((c) => c.status === 'available').length;
    return {
      ...book,
      categoryName: category?.name ?? 'Umum',
      categorySlug: category?.slug ?? 'umum',
      totalCopies: copies.length,
      availableCopies,
      ...(includeCopies ? { copies } : {}),
    };
  }

  searchCatalog(params: {
    q?: string;
    categoryId?: string;
    availability?: 'all' | 'available' | 'unavailable';
    sort?: 'popular' | 'newest' | 'title_asc' | 'title_desc';
  }): BookWithAvailability[] {
    const query = (params.q ?? '').trim().toLowerCase();
    let list = this.books.map((b) => this.enrichBook(b, false));

    if (query) {
      list = list.filter(
        (b) =>
          b.title.toLowerCase().includes(query) ||
          b.author.toLowerCase().includes(query) ||
          b.isbn.toLowerCase().includes(query) ||
          b.callNumber.toLowerCase().includes(query) ||
          b.synopsis.toLowerCase().includes(query) ||
          b.categoryName.toLowerCase().includes(query)
      );
    }

    if (params.categoryId && params.categoryId !== 'all') {
      list = list.filter((b) => b.categoryId === params.categoryId);
    }

    if (params.availability === 'available') {
      list = list.filter((b) => b.availableCopies > 0);
    } else if (params.availability === 'unavailable') {
      list = list.filter((b) => b.availableCopies === 0);
    }

    switch (params.sort) {
      case 'title_asc':
        list.sort((a, b) => a.title.localeCompare(b.title, 'id'));
        break;
      case 'title_desc':
        list.sort((a, b) => b.title.localeCompare(a.title, 'id'));
        break;
      case 'newest':
        list.sort((a, b) => b.publishYear - a.publishYear || b.createdAt.localeCompare(a.createdAt));
        break;
      case 'popular':
      default:
        list.sort((a, b) => b.totalLoansCount - a.totalLoansCount);
        break;
    }

    return list;
  }

  getBookDetail(bookId: string): BookWithAvailability | null {
    const book = this.books.find((b) => b.id === bookId);
    if (!book) return null;
    return this.enrichBook(book, true);
  }

  getEnrichedLoans(filterMemberId?: string): LoanRecord[] {
    const source = filterMemberId
      ? this.loans.filter((l) => l.memberId === filterMemberId)
      : this.loans;

    return source
      .map((l) => {
        const member = this.members.find((m) => m.id === l.memberId);
        const book = this.books.find((b) => b.id === l.bookId);
        const copy = this.bookCopies.find((c) => c.id === l.bookCopyId);
        return {
          ...l,
          memberName: member?.fullName ?? 'Anggota Tidak Ditemukan',
          memberCode: member?.memberCode ?? '-',
          memberClassOrDept: member?.classOrDept ?? '-',
          bookTitle: book?.title ?? 'Judul Dihapus',
          bookCallNumber: book?.callNumber ?? '-',
          copyCode: copy?.copyCode ?? '-',
        };
      })
      .sort((a, b) => b.loanDate.localeCompare(a.loanDate) || b.id.localeCompare(a.id));
  }

  getMembersWithStats(): Member[] {
    return this.members.map((m) => ({
      ...m,
      activeLoansCount: this.loans.filter((l) => l.memberId === m.id && l.status !== 'returned').length,
    }));
  }

  getSummaryReport(): LibrarySummaryReport {
    const enrichedBooks = this.books.map((b) => this.enrichBook(b));
    const availableCopies = this.bookCopies.filter((c) => c.status === 'available').length;
    const borrowedCopies = this.bookCopies.filter((c) => c.status === 'borrowed').length;
    const maintenanceCopies = this.bookCopies.filter((c) => c.status === 'maintenance').length;

    return {
      totalTitles: this.books.length,
      totalCopies: this.bookCopies.length,
      availableCopies,
      borrowedCopies,
      maintenanceCopies,
      activeLoans: this.loans.filter((l) => l.status === 'active').length,
      overdueLoans: this.loans.filter((l) => l.status === 'overdue').length,
      totalMembers: this.members.length,
      topBorrowedBooks: [...enrichedBooks]
        .sort((a, b) => b.totalLoansCount - a.totalLoansCount)
        .slice(0, 5)
        .map((b) => ({
          id: b.id,
          title: b.title,
          author: b.author,
          totalLoansCount: b.totalLoansCount,
          availableCopies: b.availableCopies,
          totalCopies: b.totalCopies,
        })),
      categoryBreakdown: this.categories.map((cat) => {
        const catBooks = enrichedBooks.filter((b) => b.categoryId === cat.id);
        return {
          categoryId: cat.id,
          categoryName: cat.name,
          titlesCount: catBooks.length,
          copiesCount: catBooks.reduce((sum, b) => sum + b.totalCopies, 0),
        };
      }),
    };
  }

  addAudit(entry: Omit<AuditLogEntry, 'id' | 'timestamp'>) {
    this.auditLogs.unshift({
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      ...entry,
    });
  }

  exportSnapshot(): LibraryDatabaseSnapshot {
    return {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      categories: structuredClone(this.categories),
      books: structuredClone(this.books),
      bookCopies: structuredClone(this.bookCopies),
      members: structuredClone(this.members),
      loans: structuredClone(this.loans),
      auditLogs: structuredClone(this.auditLogs),
    };
  }

  restoreSnapshot(snapshot: LibraryDatabaseSnapshot, actorName: string, actorRole: UserRole) {
    this.categories = structuredClone(snapshot.categories);
    this.books = structuredClone(snapshot.books);
    this.bookCopies = structuredClone(snapshot.bookCopies);
    this.members = structuredClone(snapshot.members);
    this.loans = structuredClone(snapshot.loans);
    this.auditLogs = structuredClone(snapshot.auditLogs);
    this.addAudit({
      actorName,
      actorRole,
      action: 'PULIHKAN_CADANGAN',
      targetType: 'backup',
      targetSummary: `Memulihkan ${this.books.length} judul buku, ${this.bookCopies.length} eksemplar, dan ${this.members.length} anggota`,
    });
  }
}

export const store = new LibraryStore();
