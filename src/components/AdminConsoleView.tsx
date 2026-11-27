import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Download, Lock, Plus, ShieldAlert, Upload } from 'lucide-react';
import { api } from '../lib/api';
import type {
  AuditLogEntry,
  BookWithAvailability,
  Category,
  CoverKey,
  LibrarySummaryReport,
  Member,
  UserSession,
} from '../types';

interface AdminConsoleViewProps {
  user: UserSession | null;
  categories: Category[];
  onOpenLogin: () => void;
  onDataMutated: () => void;
}

type AdminTab = 'collections' | 'members' | 'reports' | 'backup';

export function AdminConsoleView({
  user,
  categories,
  onOpenLogin,
  onDataMutated,
}: AdminConsoleViewProps) {
  const [tab, setTab] = useState<AdminTab>('collections');
  const [books, setBooks] = useState<BookWithAvailability[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [report, setReport] = useState<LibrarySummaryReport | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [isbn, setIsbn] = useState('');
  const [callNumber, setCallNumber] = useState('');
  const [publisher, setPublisher] = useState('');
  const [publishYear, setPublishYear] = useState(2026);
  const [pages, setPages] = useState(220);
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? 'cat-sastra');
  const [coverKey, setCoverKey] = useState<CoverKey>('fiction');
  const [initialCopies, setInitialCopies] = useState(2);
  const [shelfLocation, setShelfLocation] = useState('Rak Utama A1');
  const [synopsis, setSynopsis] = useState('');

  const [copyBookId, setCopyBookId] = useState('');
  const [copyShelf, setCopyShelf] = useState('Rak Utama A2');
  const [copyCondition, setCopyCondition] = useState<'Baik' | 'Cukup' | 'Perbaikan'>('Baik');

  const [memberName, setMemberName] = useState('');
  const [memberType, setMemberType] = useState<'siswa' | 'guru'>('siswa');
  const [classOrDept, setClassOrDept] = useState('');
  const [memberEmail, setMemberEmail] = useState('');

  const isStaff = user?.role === 'admin' || user?.role === 'petugas';
  const isAdmin = user?.role === 'admin';

  const loadAdminData = useCallback(async () => {
    if (!isStaff) return;
    setLoading(true);
    try {
      const [catRes, memRes, repRes, logRes] = await Promise.all([
        api.getCatalog({ sort: 'newest' }),
        api.getMembers(),
        api.getReportSummary(),
        api.getAuditLogs(),
      ]);
      setBooks(catRes.books);
      setMembers(memRes.members);
      setReport(repRes.report);
      setAuditLogs(logRes.logs);
      if (!copyBookId && catRes.books.length > 0) {
        setCopyBookId(catRes.books[0].id);
      }
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal memuat data administrasi.',
      });
    } finally {
      setLoading(false);
    }
  }, [isStaff, copyBookId]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto bg-[#F0F3EB] border border-[#DDE4D7] rounded-3xl p-10 text-center space-y-4 m3-view-enter">
        <Lock className="w-8 h-8 text-[#556055] mx-auto" />
        <h1 className="font-editorial text-2xl font-semibold text-[#1C211C]">
          Panel Administrasi Perpustakaan
        </h1>
        <p className="text-sm text-[#556055]">
          Silakan masuk sebagai Petugas atau Admin untuk mengelola koleksi, anggota, laporan, dan audit log.
        </p>
        <button
          type="button"
          onClick={onOpenLogin}
          className="px-5 py-2.5 text-sm font-medium text-white bg-[#3A5A40] rounded-2xl hover:bg-[#2E4933] cursor-pointer m3-press"
        >
          Masuk Akun
        </button>
      </div>
    );
  }

  if (!isStaff) {
    return (
      <div className="max-w-2xl mx-auto bg-[#F0F3EB] border border-[#DDE4D7] rounded-3xl p-10 text-center space-y-3 m3-view-enter">
        <ShieldAlert className="w-8 h-8 text-[#8A5A44] mx-auto" />
        <h1 className="font-editorial text-2xl font-semibold text-[#1C211C]">
          Akses Terbatas untuk Petugas &amp; Admin
        </h1>
        <p className="text-sm text-[#556055] leading-relaxed">
          Anda masuk sebagai <strong className="text-[#1C211C]">{user.role}</strong>. Sesuai kebijakan
          otorisasi backend, pengelolaan bibliografi, data anggota, dan audit log hanya dapat diakses oleh
          Petugas Perpustakaan dan Admin Sistem.
        </p>
      </div>
    );
  }

  async function handleAddBook(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);
    try {
      const res = await api.createBook({
        title,
        author,
        isbn,
        callNumber,
        publisher,
        publishYear,
        pages,
        categoryId,
        synopsis,
        coverKey,
        initialCopies,
        shelfLocation,
      });
      setFeedback({
        type: 'ok',
        text: `Buku "${res.book.title}" ditambahkan beserta ${res.book.totalCopies} eksemplar.`,
      });
      setTitle('');
      setAuthor('');
      setIsbn('');
      setCallNumber('');
      setPublisher('');
      setSynopsis('');
      onDataMutated();
      await loadAdminData();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal menambah buku.',
      });
    }
  }

  async function handleAddCopy(e: FormEvent) {
    e.preventDefault();
    if (!copyBookId) return;
    setFeedback(null);
    try {
      const res = await api.addCopy(copyBookId, copyShelf, copyCondition);
      setFeedback({
        type: 'ok',
        text: `Eksemplar baru ditambahkan ke "${res.book.title}" (Total ${res.book.totalCopies} eksemplar).`,
      });
      onDataMutated();
      await loadAdminData();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal menambah eksemplar.',
      });
    }
  }

  async function handleAddMember(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);
    try {
      const res = await api.createMember({
        fullName: memberName,
        memberType,
        classOrDept,
        email: memberEmail,
      });
      setFeedback({
        type: 'ok',
        text: `Anggota ${res.member.fullName} terdaftar dengan nomor ${res.member.memberCode}.`,
      });
      setMemberName('');
      setClassOrDept('');
      setMemberEmail('');
      await loadAdminData();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal mendaftarkan anggota.',
      });
    }
  }

  async function handleExportBackup() {
    setFeedback(null);
    try {
      const res = await api.exportBackup();
      const blob = new Blob([JSON.stringify(res.snapshot, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `perpustakaan-digital-backup-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(url);
      setFeedback({ type: 'ok', text: 'File cadangan JSON berhasil diunduh.' });
      await loadAdminData();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal mengekspor cadangan.',
      });
    }
  }

  async function handleRestoreFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const res = await api.restoreBackup(parsed);
      setFeedback({
        type: 'ok',
        text: `Pemulihan berhasil: ${res.restoredCounts.books} judul, ${res.restoredCounts.copies} eksemplar, ${res.restoredCounts.members} anggota.`,
      });
      onDataMutated();
      await loadAdminData();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal memulihkan file cadangan JSON.',
      });
    } finally {
      e.target.value = '';
    }
  }

  return (
    <div className="space-y-8 m3-view-enter">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#556055] font-medium">
            Pengelolaan Perpustakaan · Otorisasi {isAdmin ? 'Admin Sistem' : 'Petugas'}
          </p>
          <h1 className="font-editorial text-3xl font-semibold text-[#1C211C] mt-1">
            Administrasi &amp; Laporan
          </h1>
        </div>

        <div className="inline-flex flex-wrap items-center bg-[#F0F3EB] border border-[#DDE4D7] rounded-2xl p-1 gap-1">
          {(
            [
              { id: 'collections', label: 'Koleksi & Eksemplar' },
              { id: 'members', label: 'Anggota' },
              { id: 'reports', label: 'Laporan & Audit' },
              { id: 'backup', label: 'Cadangan Data' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-2 text-xs font-medium rounded-xl whitespace-nowrap shrink-0 cursor-pointer m3-press ${
                tab === item.id
                  ? 'bg-[#3A5A40] text-white'
                  : 'text-[#556055] hover:bg-[#E6ECE0] hover:text-[#1C211C]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-2xl border text-sm m3-view-enter ${
            feedback.type === 'ok'
              ? 'bg-[#CFE1CF]/60 border-[#3A5A40]/25 text-[#1B3120]'
              : 'bg-[#8A5A44]/10 border-[#8A5A44]/25 text-[#8A5A44]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {loading && <div className="text-sm text-[#556055]">Memuat data administrasi...</div>}

      {/* Tab 1: Collections */}
      {tab === 'collections' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 m3-view-enter">
          <section className="lg:col-span-7 bg-[#F0F3EB] border border-[#DDE4D7] rounded-3xl p-6 sm:p-7 space-y-5">
            <h2 className="font-editorial text-lg font-semibold text-[#1C211C] border-b border-[#DDE4D7] pb-3">
              Tambah Judul Buku Baru
            </h2>
            <form onSubmit={handleAddBook} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2 space-y-1">
                <label className="block text-xs font-medium text-[#1C211C]">Judul Buku</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Fisika Dasar Mekanika"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FCFDF9] border border-[#DDE4D7] rounded-2xl focus:outline-none focus:border-[#3A5A40]"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#1C211C]">Penulis</label>
                <input
                  type="text"
                  required
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder="Nama penulis"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FCFDF9] border border-[#DDE4D7] rounded-2xl focus:outline-none focus:border-[#3A5A40]"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#1C211C]">ISBN</label>
                <input
                  type="text"
                  required
                  value={isbn}
                  onChange={(e) => setIsbn(e.target.value)}
                  placeholder="978-602-..."
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FCFDF9] border border-[#DDE4D7] rounded-2xl font-mono focus:outline-none focus:border-[#3A5A40]"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#1C211C]">Kategori</label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FCFDF9] border border-[#DDE4D7] rounded-2xl focus:outline-none focus:border-[#3A5A40]"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#1C211C]">Nomor Panggil</label>
                <input
                  type="text"
                  value={callNumber}
                  onChange={(e) => setCallNumber(e.target.value)}
                  placeholder="531.1 PRA f"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FCFDF9] border border-[#DDE4D7] rounded-2xl font-mono focus:outline-none focus:border-[#3A5A40]"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#1C211C]">Penerbit</label>
                <input
                  type="text"
                  value={publisher}
                  onChange={(e) => setPublisher(e.target.value)}
                  placeholder="Nama penerbit"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FCFDF9] border border-[#DDE4D7] rounded-2xl focus:outline-none focus:border-[#3A5A40]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#1C211C]">Tahun</label>
                  <input
                    type="number"
                    value={publishYear}
                    onChange={(e) => setPublishYear(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FCFDF9] border border-[#DDE4D7] rounded-2xl tabular-nums focus:outline-none focus:border-[#3A5A40]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#1C211C]">Halaman</label>
                  <input
                    type="number"
                    value={pages}
                    onChange={(e) => setPages(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FCFDF9] border border-[#DDE4D7] rounded-2xl tabular-nums focus:outline-none focus:border-[#3A5A40]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#1C211C]">Tema Sampul</label>
                <select
                  value={coverKey}
                  onChange={(e) => setCoverKey(e.target.value as CoverKey)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FCFDF9] border border-[#DDE4D7] rounded-2xl focus:outline-none focus:border-[#3A5A40]"
                >
                  <option value="fiction">Sastra &amp; Fiksi</option>
                  <option value="science">Sains &amp; Astronomi</option>
                  <option value="history">Sejarah &amp; Arsip</option>
                  <option value="computing">Komputasi &amp; Matematika</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#1C211C]">Jumlah Eksemplar</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={initialCopies}
                    onChange={(e) => setInitialCopies(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FCFDF9] border border-[#DDE4D7] rounded-2xl tabular-nums focus:outline-none focus:border-[#3A5A40]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#1C211C]">Lokasi Rak</label>
                  <input
                    type="text"
                    value={shelfLocation}
                    onChange={(e) => setShelfLocation(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FCFDF9] border border-[#DDE4D7] rounded-2xl focus:outline-none focus:border-[#3A5A40]"
                  />
                </div>
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="block text-xs font-medium text-[#1C211C]">Sinopsis Singkat</label>
                <textarea
                  rows={3}
                  value={synopsis}
                  onChange={(e) => setSynopsis(e.target.value)}
                  placeholder="Ringkasan materi atau topik buku..."
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FCFDF9] border border-[#DDE4D7] rounded-2xl focus:outline-none focus:border-[#3A5A40]"
                />
              </div>

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#3A5A40] rounded-2xl hover:bg-[#2E4933] cursor-pointer m3-press"
                >
                  <Plus className="w-4 h-4" />
                  Simpan Judul ke Katalog
                </button>
              </div>
            </form>
          </section>

          <section className="lg:col-span-5 bg-[#FCFDF9] border border-[#DDE4D7] rounded-3xl p-6 sm:p-7 space-y-5 self-start">
            <h2 className="font-editorial text-lg font-semibold text-[#1C211C] border-b border-[#DDE4D7] pb-3">
              Tambah Eksemplar Fisik
            </h2>
            <form onSubmit={handleAddCopy} className="space-y-4">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#1C211C]">Judul Buku</label>
                <select
                  value={copyBookId}
                  onChange={(e) => setCopyBookId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F0F3EB] border border-[#DDE4D7] rounded-2xl focus:outline-none focus:border-[#3A5A40]"
                >
                  {books.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title} ({b.totalCopies} eksemplar)
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#1C211C]">Lokasi Rak</label>
                <input
                  type="text"
                  required
                  value={copyShelf}
                  onChange={(e) => setCopyShelf(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F0F3EB] border border-[#DDE4D7] rounded-2xl focus:outline-none focus:border-[#3A5A40]"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#1C211C]">Kondisi Fisik</label>
                <select
                  value={copyCondition}
                  onChange={(e) => setCopyCondition(e.target.value as typeof copyCondition)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F0F3EB] border border-[#DDE4D7] rounded-2xl focus:outline-none focus:border-[#3A5A40]"
                >
                  <option value="Baik">Baik (Tersedia)</option>
                  <option value="Cukup">Cukup (Tersedia)</option>
                  <option value="Perbaikan">Perbaikan (Ditahan sementara)</option>
                </select>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 text-sm font-medium text-[#1B3120] bg-[#CFE1CF] hover:bg-[#C1D8C1] rounded-2xl cursor-pointer m3-press"
              >
                Tambahkan Eksemplar
              </button>
            </form>
          </section>
        </div>
      )}

      {/* Tab 2: Members */}
      {tab === 'members' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 m3-view-enter">
          <section className="lg:col-span-4 bg-[#F0F3EB] border border-[#DDE4D7] rounded-3xl p-6 space-y-4 self-start">
            <h2 className="font-editorial text-lg font-semibold text-[#1C211C] border-b border-[#DDE4D7] pb-3">
              Daftarkan Anggota Baru
            </h2>
            <form onSubmit={handleAddMember} className="space-y-4">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#1C211C]">Nama Lengkap</label>
                <input
                  type="text"
                  required
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  placeholder="Nama siswa atau guru"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FCFDF9] border border-[#DDE4D7] rounded-2xl focus:outline-none focus:border-[#3A5A40]"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#1C211C]">Jenis Keanggotaan</label>
                <select
                  value={memberType}
                  onChange={(e) => setMemberType(e.target.value as 'siswa' | 'guru')}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FCFDF9] border border-[#DDE4D7] rounded-2xl focus:outline-none focus:border-[#3A5A40]"
                >
                  <option value="siswa">Siswa</option>
                  <option value="guru">Guru</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#1C211C]">Kelas / Mata Pelajaran</label>
                <input
                  type="text"
                  required
                  value={classOrDept}
                  onChange={(e) => setClassOrDept(e.target.value)}
                  placeholder="Contoh: XI IPA 1 atau Matematika"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FCFDF9] border border-[#DDE4D7] rounded-2xl focus:outline-none focus:border-[#3A5A40]"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#1C211C]">Email Sekolah</label>
                <input
                  type="email"
                  required
                  value={memberEmail}
                  onChange={(e) => setMemberEmail(e.target.value)}
                  placeholder="nama@example.sch.id"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FCFDF9] border border-[#DDE4D7] rounded-2xl focus:outline-none focus:border-[#3A5A40]"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#3A5A40] rounded-2xl hover:bg-[#2E4933] cursor-pointer m3-press"
              >
                Simpan Anggota
              </button>
            </form>
          </section>

          <section className="lg:col-span-8 bg-[#FCFDF9] border border-[#DDE4D7] rounded-3xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F0F3EB] border-b border-[#DDE4D7] text-xs text-[#556055]">
                  <tr>
                    <th className="py-3.5 px-5 font-medium">Nomor Anggota</th>
                    <th className="py-3.5 px-4 font-medium">Nama Lengkap</th>
                    <th className="py-3.5 px-4 font-medium">Peran</th>
                    <th className="py-3.5 px-4 font-medium">Kelas / Bagian</th>
                    <th className="py-3.5 px-5 font-medium text-right">Pinjaman Aktif</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDE4D7]">
                  {members.map((m) => (
                    <tr key={m.id} className="hover:bg-[#F0F3EB]/70 transition-colors">
                      <td className="py-3.5 px-5 font-mono text-xs text-[#1C211C] tabular-nums">
                        {m.memberCode}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-[#1C211C]">{m.fullName}</div>
                        <div className="text-xs text-[#556055]">{m.email}</div>
                      </td>
                      <td className="py-3.5 px-4 capitalize text-[#556055]">{m.memberType}</td>
                      <td className="py-3.5 px-4 text-[#1C211C]">{m.classOrDept}</td>
                      <td className="py-3.5 px-5 text-right font-mono text-xs tabular-nums">
                        {m.activeLoansCount ?? 0}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* Tab 3: Reports & Audit Logs */}
      {tab === 'reports' && report && (
        <div className="space-y-8 m3-view-enter">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#F0F3EB] border border-[#DDE4D7] rounded-3xl p-5 m3-card">
              <p className="text-xs text-[#556055]">Total Judul &amp; Eksemplar</p>
              <p className="font-editorial text-2xl font-semibold text-[#1C211C] mt-1 tabular-nums">
                {report.totalTitles} judul · {report.totalCopies} eks.
              </p>
            </div>
            <div className="bg-[#E6ECE0] border border-[#DDE4D7] rounded-3xl p-5 m3-card">
              <p className="text-xs text-[#556055]">Eksemplar Tersedia</p>
              <p className="font-editorial text-2xl font-semibold text-[#3A5A40] mt-1 tabular-nums">
                {report.availableCopies} eksemplar
              </p>
            </div>
            <div className="bg-[#F0F3EB] border border-[#DDE4D7] rounded-3xl p-5 m3-card">
              <p className="text-xs text-[#556055]">Pinjaman Aktif / Terlambat</p>
              <p className="font-editorial text-2xl font-semibold text-[#8A5A44] mt-1 tabular-nums">
                {report.activeLoans} aktif · {report.overdueLoans} terlambat
              </p>
            </div>
            <div className="bg-[#FCFDF9] border border-[#DDE4D7] rounded-3xl p-5 m3-card">
              <p className="text-xs text-[#556055]">Anggota Terdaftar</p>
              <p className="font-editorial text-2xl font-semibold text-[#1C211C] mt-1 tabular-nums">
                {report.totalMembers} anggota
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-[#FCFDF9] border border-[#DDE4D7] rounded-3xl p-6 space-y-4">
              <h2 className="font-editorial text-lg font-semibold text-[#1C211C]">
                Buku Paling Sering Dipinjam
              </h2>
              <div className="divide-y divide-[#DDE4D7]">
                {report.topBorrowedBooks.map((item, idx) => (
                  <div
                    key={item.id}
                    className="py-3 flex items-center justify-between gap-4 text-sm hover:bg-[#F0F3EB]/50 rounded-xl px-2 -mx-2 transition-colors"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-xs text-[#556055] mr-2 tabular-nums">
                        0{idx + 1}.
                      </span>
                      <span className="font-medium text-[#1C211C]">{item.title}</span>
                      <p className="text-xs text-[#556055] ml-6">{item.author}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono text-xs font-medium text-[#3A5A40] tabular-nums">
                        {item.totalLoansCount}x dipinjam
                      </div>
                      <div className="text-xs text-[#556055] tabular-nums">
                        Sisa {item.availableCopies}/{item.totalCopies}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-[#FCFDF9] border border-[#DDE4D7] rounded-3xl p-6 space-y-4">
              <h2 className="font-editorial text-lg font-semibold text-[#1C211C]">
                Sebaran Koleksi per Kategori
              </h2>
              <div className="divide-y divide-[#DDE4D7]">
                {report.categoryBreakdown.map((cat) => (
                  <div
                    key={cat.categoryId}
                    className="py-3 flex items-center justify-between gap-4 text-sm hover:bg-[#F0F3EB]/50 rounded-xl px-2 -mx-2 transition-colors"
                  >
                    <span className="font-medium text-[#1C211C]">{cat.categoryName}</span>
                    <span className="font-mono text-xs text-[#556055] tabular-nums">
                      {cat.titlesCount} judul · {cat.copiesCount} eksemplar
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <section className="bg-[#FCFDF9] border border-[#DDE4D7] rounded-3xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#DDE4D7]">
              <h2 className="font-editorial text-lg font-semibold text-[#1C211C]">
                Audit Log Aktivitas Administratif
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F0F3EB] border-b border-[#DDE4D7] text-xs text-[#556055]">
                  <tr>
                    <th className="py-3 px-5 font-medium">Waktu</th>
                    <th className="py-3 px-4 font-medium">Pelaksana</th>
                    <th className="py-3 px-4 font-medium">Aksi</th>
                    <th className="py-3 px-5 font-medium">Ringkasan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDE4D7]">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-[#F0F3EB]/70 transition-colors">
                      <td className="py-2.5 px-5 font-mono text-xs text-[#556055] tabular-nums whitespace-nowrap">
                        {new Date(log.timestamp).toLocaleString('id-ID')}
                      </td>
                      <td className="py-2.5 px-4 text-[#1C211C] whitespace-nowrap">
                        {log.actorName} ({log.actorRole})
                      </td>
                      <td className="py-2.5 px-4 font-mono text-xs text-[#3A5A40] whitespace-nowrap">
                        {log.action}
                      </td>
                      <td className="py-2.5 px-5 text-[#1C211C]/90">{log.targetSummary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* Tab 4: Backup & Restore */}
      {tab === 'backup' && (
        <section className="bg-[#F0F3EB] border border-[#DDE4D7] rounded-3xl p-6 sm:p-8 max-w-2xl space-y-6 m3-view-enter">
          <div className="space-y-1.5">
            <h2 className="font-editorial text-xl font-semibold text-[#1C211C]">
              Pencadangan &amp; Pemulihan Data Uji
            </h2>
            <p className="text-sm text-[#556055] leading-relaxed">
              Ekspor seluruh data katalog, eksemplar, anggota, dan riwayat sirkulasi ke file JSON, atau
              pulihkan dari cadangan sebelumnya. Fitur ini dibatasi khusus untuk peran Admin Sistem.
            </p>
          </div>

          {!isAdmin ? (
            <div className="p-4 bg-[#FCFDF9] border border-[#DDE4D7] rounded-2xl text-sm text-[#556055]">
              Anda masuk sebagai <strong>Petugas</strong>. Ekspor dan pemulihan cadangan hanya diizinkan
              untuk akun <strong>Admin</strong>.
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={handleExportBackup}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#3A5A40] rounded-2xl hover:bg-[#2E4933] cursor-pointer m3-press"
              >
                <Download className="w-4 h-4" />
                Ekspor Cadangan JSON
              </button>

              <label className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#1B3120] bg-[#CFE1CF] hover:bg-[#C1D8C1] rounded-2xl cursor-pointer m3-press">
                <Upload className="w-4 h-4" />
                Pulihkan dari File JSON
                <input
                  type="file"
                  accept="application/json,.json"
                  onChange={handleRestoreFile}
                  className="sr-only"
                />
              </label>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
