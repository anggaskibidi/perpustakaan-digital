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
      <div className="max-w-2xl mx-auto bg-[#F0F3EB] border border-[#DDE4D7] rounded-3xl p-10 text-center space-y-4 m3-view-enter">
        <Lock className="w-8 h-8 text-[#556055] mx-auto" />
        <h1 className="font-editorial text-2xl font-semibold text-[#1C211C]">
          Layanan Sirkulasi &amp; Riwayat Pinjaman
        </h1>
        <p className="text-sm text-[#556055] leading-relaxed">
          Masuk dengan akun siswa atau guru untuk melihat riwayat pinjaman pribadi Anda, atau masuk sebagai
          petugas dan admin untuk mencatat transaksi peminjaman dan pengembalian buku.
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

  const filteredLoans = loans.filter((l) => (statusFilter === 'all' ? true : l.status === statusFilter));

  return (
    <div className="space-y-8 m3-view-enter">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#556055] font-medium">
            {isStaff ? 'Meja Sirkulasi Petugas' : 'Riwayat Peminjaman Pribadi'}
          </p>
          <h1 className="font-editorial text-3xl font-semibold text-[#1C211C] mt-1">
            {isStaff ? 'Peminjaman & Pengembalian' : `Pinjaman ${user.fullName}`}
          </h1>
          {!isStaff && user.memberCode && (
            <p className="text-sm text-[#556055] mt-1">
              Nomor Anggota <span className="font-mono text-xs">{user.memberCode}</span> · {user.classOrDept}
            </p>
          )}
        </div>

        <div className="inline-flex items-center bg-[#F0F3EB] border border-[#DDE4D7] rounded-2xl p-1 gap-0.5 self-start">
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
              className={`px-3.5 py-1.5 text-xs font-medium rounded-xl whitespace-nowrap shrink-0 cursor-pointer m3-press ${
                statusFilter === tab.id
                  ? 'bg-[#FCFDF9] text-[#1B3120] border border-[#DDE4D7]'
                  : 'text-[#556055] hover:text-[#1C211C]'
              }`}
            >
              {tab.label}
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

      {/* Staff Checkout Form */}
      {isStaff && (
        <section className="bg-[#F0F3EB] border border-[#DDE4D7] rounded-3xl p-6 sm:p-7 space-y-5">
          <div className="flex items-center justify-between gap-4 border-b border-[#DDE4D7] pb-4">
            <div>
              <h2 className="font-editorial text-lg font-semibold text-[#1C211C]">
                Catat Peminjaman Baru
              </h2>
              <p className="text-xs text-[#556055] mt-0.5">
                Stok eksemplar otomatis berkurang dan dicatat ke audit log setelah dikonfirmasi.
              </p>
            </div>
          </div>

          <form onSubmit={handleCreateLoan} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-4 space-y-1.5">
              <label htmlFor="loan-member" className="block text-xs font-medium text-[#1C211C]">
                Anggota Peminjam
              </label>
              <select
                id="loan-member"
                required
                value={selectedMemberId}
                onChange={(e) => setSelectedMemberId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FCFDF9] border border-[#DDE4D7] rounded-2xl text-[#1C211C] focus:outline-none focus:border-[#3A5A40]"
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
              <label htmlFor="loan-book" className="block text-xs font-medium text-[#1C211C]">
                Judul Buku Tersedia
              </label>
              <select
                id="loan-book"
                required
                value={selectedBookId}
                onChange={(e) => setSelectedBookId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FCFDF9] border border-[#DDE4D7] rounded-2xl text-[#1C211C] focus:outline-none focus:border-[#3A5A40]"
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
              <label htmlFor="loan-days" className="block text-xs font-medium text-[#1C211C]">
                Lama Pinjam (Hari)
              </label>
              <input
                id="loan-days"
                type="number"
                min={1}
                max={30}
                value={dueDays}
                onChange={(e) => setDueDays(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FCFDF9] border border-[#DDE4D7] rounded-2xl text-[#1C211C] tabular-nums focus:outline-none focus:border-[#3A5A40]"
              />
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#3A5A40] rounded-2xl hover:bg-[#2E4933] disabled:opacity-50 whitespace-nowrap cursor-pointer m3-press"
              >
                {submitting ? 'Menyimpan...' : 'Pinjamkan'}
              </button>
            </div>

            <div className="md:col-span-12 space-y-1.5">
              <label htmlFor="loan-notes" className="block text-xs font-medium text-[#1C211C]">
                Catatan Transaksi (Opsional)
              </label>
              <input
                id="loan-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Misal: Keperluan praktikum kelas atau tugas kelompok"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FCFDF9] border border-[#DDE4D7] rounded-2xl text-[#1C211C] focus:outline-none focus:border-[#3A5A40]"
              />
            </div>
          </form>
        </section>
      )}

      {/* Loans Table */}
      <section className="bg-[#FCFDF9] border border-[#DDE4D7] rounded-3xl overflow-hidden">
        {loading && (
          <div className="p-10 text-center text-sm text-[#556055]">Memuat catatan transaksi...</div>
        )}

        {error && <div className="p-8 text-center text-sm text-[#8A5A44]">{error}</div>}

        {!loading && !error && filteredLoans.length === 0 && (
          <div className="p-10 text-center space-y-2">
            <BookCheck className="w-7 h-7 text-[#556055] mx-auto" />
            <p className="text-sm text-[#556055]">Belum ada transaksi peminjaman pada filter ini.</p>
          </div>
        )}

        {!loading && !error && filteredLoans.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F0F3EB] border-b border-[#DDE4D7] text-xs text-[#556055]">
                <tr>
                  <th className="py-3.5 px-5 font-medium">Kode Transaksi</th>
                  {isStaff && <th className="py-3.5 px-4 font-medium">Peminjam</th>}
                  <th className="py-3.5 px-4 font-medium">Judul &amp; Eksemplar</th>
                  <th className="py-3.5 px-4 font-medium">Tanggal Pinjam</th>
                  <th className="py-3.5 px-4 font-medium">Jatuh Tempo</th>
                  <th className="py-3.5 px-4 font-medium">Status</th>
                  {isStaff && <th className="py-3.5 px-5 font-medium text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE4D7]">
                {filteredLoans.map((loan) => (
                  <tr key={loan.id} className="hover:bg-[#F0F3EB]/70 transition-colors">
                    <td className="py-3.5 px-5 font-mono text-xs text-[#1C211C] tabular-nums whitespace-nowrap">
                      {loan.loanCode}
                    </td>
                    {isStaff && (
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-[#1C211C]">{loan.memberName}</div>
                        <div className="text-xs text-[#556055]">
                          {loan.memberCode} · {loan.memberClassOrDept}
                        </div>
                      </td>
                    )}
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#1C211C]">{loan.bookTitle}</div>
                      <div className="font-mono text-xs text-[#556055] tabular-nums">
                        {loan.copyCode} · {loan.bookCallNumber}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[#556055] tabular-nums whitespace-nowrap">
                      {loan.loanDate}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[#1C211C] tabular-nums whitespace-nowrap">
                      {loan.dueDate}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {loan.status === 'active' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3A5A40]">
                          <Clock className="w-3.5 h-3.5" />
                          Dipinjam
                        </span>
                      )}
                      {loan.status === 'overdue' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8A5A44]">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Terlambat
                        </span>
                      )}
                      {loan.status === 'returned' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1B3120]">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Kembali ({loan.returnDate})
                        </span>
                      )}
                    </td>
                    {isStaff && (
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        {loan.status !== 'returned' ? (
                          <button
                            type="button"
                            onClick={() => handleReturnLoan(loan.id)}
                            className="px-3.5 py-1.5 text-xs font-medium text-[#1B3120] bg-[#CFE1CF] hover:bg-[#C1D8C1] rounded-xl cursor-pointer m3-press"
                          >
                            Catat Pengembalian
                          </button>
                        ) : (
                          <span className="text-xs text-[#556055]">Selesai</span>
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
