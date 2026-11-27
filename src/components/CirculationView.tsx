import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AlertTriangle, BookCheck, CheckCircle2, Clock, Lock } from 'lucide-react';
import { api } from '../lib/api';
import type { BookWithAvailability, LoanRecord, Member, UserSession } from '../types';

interface CirculationViewProps {
  user: UserSession | null;
  preselectedBookId?: string | null;
  onClearPreselectedBook?: () => void;
  onOpenLogin: () => void;
  onDataMutated: () => void;
}

export function CirculationView({
  user,
  preselectedBookId,
  onClearPreselectedBook,
  onOpenLogin,
  onDataMutated,
}: CirculationViewProps) {
  const [loans, setLoans] = useState<LoanRecord[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [books, setBooks] = useState<BookWithAvailability[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'overdue' | 'returned'>('all');

  // New loan form state (staff only)
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [selectedBookId, setSelectedBookId] = useState(preselectedBookId ?? '');
  const [dueDays, setDueDays] = useState(7);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const isStaff = user?.role === 'admin' || user?.role === 'petugas';

  useEffect(() => {
    if (preselectedBookId) {
      setSelectedBookId(preselectedBookId);
    }
  }, [preselectedBookId]);

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      if (isStaff) {
        const [loansRes, membersRes, catalogRes] = await Promise.all([
          api.getAllLoans(),
          api.getMembers(),
          api.getCatalog({ availability: 'available', sort: 'title_asc' }),
        ]);
        setLoans(loansRes.loans);
        setMembers(membersRes.members.filter((m) => m.status === 'active'));
        setBooks(catalogRes.books);
      } else {
        const res = await api.getMyLoans();
        setLoans(res.loans);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data sirkulasi.');
    } finally {
      setLoading(false);
    }
  }, [user, isStaff]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCreateLoan(e: FormEvent) {
    e.preventDefault();
    if (!selectedMemberId || !selectedBookId) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await api.createLoan({
        memberId: selectedMemberId,
        bookId: selectedBookId,
        dueDays,
        notes,
      });
      setFeedback({
        type: 'ok',
        text: `Peminjaman ${res.loan.loanCode} tercatat untuk ${res.loan.memberName} (eksemplar ${res.loan.copyCode}).`,
      });
      setSelectedMemberId('');
      setSelectedBookId('');
      setNotes('');
      onClearPreselectedBook?.();
      onDataMutated();
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal mencatat peminjaman.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReturnLoan(loanId: string) {
    setFeedback(null);
    try {
      const res = await api.returnLoan(loanId);
      setFeedback({
        type: 'ok',
        text: `Pengembalian ${res.loan.loanCode} selesai. Eksemplar ${res.loan.copyCode} kembali tersedia.`,
      });
      onDataMutated();
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal memproses pengembalian.',
      });
    }
  }

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto bg-white border border-[#E5E0D8] rounded-xl p-10 text-center space-y-4">
        <Lock className="w-8 h-8 text-[#78716C] mx-auto" />
        <h1 className="font-editorial text-2xl font-semibold text-[#1C1917]">
          Layanan Sirkulasi &amp; Riwayat Pinjaman
        </h1>
        <p className="text-sm text-[#57534E] leading-relaxed">
          Masuk dengan akun siswa atau guru untuk melihat riwayat pinjaman pribadi Anda, atau masuk sebagai
          petugas dan admin untuk mencatat transaksi peminjaman dan pengembalian buku.
        </p>
        <button
          type="button"
          onClick={onOpenLogin}
          className="px-5 py-2.5 text-sm font-medium text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172E6E] transition-colors cursor-pointer"
        >
          Masuk Akun
        </button>
      </div>
    );
  }

  const filteredLoans = loans.filter((l) => (statusFilter === 'all' ? true : l.status === statusFilter));

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#78716C] font-medium">
            {isStaff ? 'Meja Sirkulasi Petugas' : 'Riwayat Peminjaman Pribadi'}
          </p>
          <h1 className="font-editorial text-3xl font-semibold text-[#1C1917] mt-1">
            {isStaff ? 'Peminjaman & Pengembalian' : `Pinjaman ${user.fullName}`}
          </h1>
          {!isStaff && user.memberCode && (
            <p className="text-sm text-[#57534E] mt-1">
              Nomor Anggota <span className="font-mono text-xs">{user.memberCode}</span> · {user.classOrDept}
            </p>
          )}
        </div>

        <div className="inline-flex items-center bg-white border border-[#E5E0D8] rounded-lg p-0.5 self-start">
          {(
            [
              { id: 'all', label: 'Semua' },
              { id: 'active', label: 'Aktif' },
              { id: 'overdue', label: 'Terlambat' },
              { id: 'returned', label: 'Selesai' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-[#F3EFE8] text-[#1C1917]'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-xl border text-sm ${
            feedback.type === 'ok'
              ? 'bg-[#14532D]/6 border-[#14532D]/25 text-[#14532D]'
              : 'bg-[#B91C1C]/6 border-[#B91C1C]/25 text-[#B91C1C]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Staff Checkout Form */}
      {isStaff && (
        <section className="bg-white border border-[#E5E0D8] rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-4 border-b border-[#E5E0D8] pb-4">
            <div>
              <h2 className="font-editorial text-lg font-semibold text-[#1C1917]">
                Catat Peminjaman Baru
              </h2>
              <p className="text-xs text-[#57534E] mt-0.5">
                Stok eksemplar otomatis berkurang dan dicatat ke audit log setelah dikonfirmasi.
              </p>
            </div>
          </div>

          <form onSubmit={handleCreateLoan} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-4 space-y-1.5">
              <label htmlFor="loan-member" className="block text-xs font-medium text-[#292524]">
                Anggota Peminjam
              </label>
              <select
                id="loan-member"
                required
                value={selectedMemberId}
                onChange={(e) => setSelectedMemberId(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
              >
                <option value="">Pilih anggota...</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.memberCode} — {m.fullName} ({m.classOrDept})
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-4 space-y-1.5">
              <label htmlFor="loan-book" className="block text-xs font-medium text-[#292524]">
                Judul Buku Tersedia
              </label>
              <select
                id="loan-book"
                required
                value={selectedBookId}
                onChange={(e) => setSelectedBookId(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
              >
                <option value="">Pilih judul buku...</option>
                {books.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title} (Sisa {b.availableCopies})
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <label htmlFor="loan-days" className="block text-xs font-medium text-[#292524]">
                Lama Pinjam (Hari)
              </label>
              <input
                id="loan-days"
                type="number"
                min={1}
                max={30}
                value={dueDays}
                onChange={(e) => setDueDays(Number(e.target.value))}
                className="w-full px-3 py-2.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] tabular-nums focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172E6E] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                {submitting ? 'Menyimpan...' : 'Pinjamkan'}
              </button>
            </div>

            <div className="md:col-span-12 space-y-1.5">
              <label htmlFor="loan-notes" className="block text-xs font-medium text-[#292524]">
                Catatan Transaksi (Opsional)
              </label>
              <input
                id="loan-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Misal: Keperluan praktikum kelas atau tugas kelompok"
                className="w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>
          </form>
        </section>
      )}

      {/* Loans Table */}
      <section className="bg-white border border-[#E5E0D8] rounded-xl overflow-hidden">
        {loading && (
          <div className="p-10 text-center text-sm text-[#57534E]">Memuat catatan transaksi...</div>
        )}

        {error && <div className="p-8 text-center text-sm text-[#B91C1C]">{error}</div>}

        {!loading && !error && filteredLoans.length === 0 && (
          <div className="p-10 text-center space-y-2">
            <BookCheck className="w-7 h-7 text-[#78716C] mx-auto" />
            <p className="text-sm text-[#57534E]">Belum ada transaksi peminjaman pada filter ini.</p>
          </div>
        )}

        {!loading && !error && filteredLoans.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FBF9F5] border-b border-[#E5E0D8] text-xs text-[#57534E]">
                <tr>
                  <th className="py-3 px-4 font-medium">Kode Transaksi</th>
                  {isStaff && <th className="py-3 px-4 font-medium">Peminjam</th>}
                  <th className="py-3 px-4 font-medium">Judul &amp; Eksemplar</th>
                  <th className="py-3 px-4 font-medium">Tanggal Pinjam</th>
                  <th className="py-3 px-4 font-medium">Jatuh Tempo</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  {isStaff && <th className="py-3 px-4 font-medium text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E0D8]">
                {filteredLoans.map((loan) => (
                  <tr key={loan.id} className="hover:bg-[#FBF9F5]/60">
                    <td className="py-3 px-4 font-mono text-xs text-[#1C1917] tabular-nums whitespace-nowrap">
                      {loan.loanCode}
                    </td>
                    {isStaff && (
                      <td className="py-3 px-4">
                        <div className="font-medium text-[#1C1917]">{loan.memberName}</div>
                        <div className="text-xs text-[#78716C]">
                          {loan.memberCode} · {loan.memberClassOrDept}
                        </div>
                      </td>
                    )}
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#1C1917]">{loan.bookTitle}</div>
                      <div className="font-mono text-xs text-[#78716C] tabular-nums">
                        {loan.copyCode} · {loan.bookCallNumber}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#57534E] tabular-nums whitespace-nowrap">
                      {loan.loanDate}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#1C1917] tabular-nums whitespace-nowrap">
                      {loan.dueDate}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {loan.status === 'active' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E3A8A]">
                          <Clock className="w-3.5 h-3.5" />
                          Dipinjam
                        </span>
                      )}
                      {loan.status === 'overdue' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B91C1C]">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Terlambat
                        </span>
                      )}
                      {loan.status === 'returned' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#14532D]">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Kembali ({loan.returnDate})
                        </span>
                      )}
                    </td>
                    {isStaff && (
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {loan.status !== 'returned' ? (
                          <button
                            type="button"
                            onClick={() => handleReturnLoan(loan.id)}
                            className="px-3 py-1.5 text-xs font-medium text-[#1E3A8A] bg-[#1E3A8A]/8 hover:bg-[#1E3A8A]/15 rounded-md transition-colors cursor-pointer"
                          >
                            Catat Pengembalian
                          </button>
                        ) : (
                          <span className="text-xs text-[#78716C]">Selesai</span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
