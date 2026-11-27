import { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, Clock, Wrench, X } from 'lucide-react';
import { api } from '../lib/api';
import { getCoverImage } from '../lib/covers';
import type { BookWithAvailability, UserSession } from '../types';

interface BookDetailModalProps {
  bookId: string | null;
  user: UserSession | null;
  onClose: () => void;
  onBorrowBook?: (bookId: string) => void;
}

export function BookDetailModal({ bookId, user, onClose, onBorrowBook }: BookDetailModalProps) {
  const [book, setBook] = useState<BookWithAvailability | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!bookId) {
      setBook(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    api
      .getBookDetail(bookId)
      .then((res) => {
        if (!cancelled) setBook(res.book);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Gagal memuat detail buku.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [bookId]);

  if (!bookId) return null;

  const isStaff = user?.role === 'admin' || user?.role === 'petugas';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-detail-title"
    >
      <div className="bg-white border border-[#E5E0D8] rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E0D8]">
          <span className="text-xs uppercase tracking-widest text-[#78716C] font-medium">
            Detail Bibliografi &amp; Eksemplar
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail buku"
            className="p-2 text-[#57534E] hover:text-[#1C1917] rounded-lg hover:bg-[#F3EFE8] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          {loading && (
            <div className="py-12 text-center text-sm text-[#57534E]">
              Memuat data katalog dari server...
            </div>
          )}

          {error && (
            <div className="py-8 text-center text-sm text-[#B91C1C]">
              {error}
            </div>
          )}

          {!loading && !error && book && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-6 items-start">
                <div className="aspect-[3/4] w-full max-w-[180px] rounded-lg overflow-hidden border border-[#E5E0D8] bg-[#F3EFE8] relative">
                  <img
                    src={getCoverImage(book.coverKey)}
                    alt={`Sampul ${book.title}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="space-y-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#78716C] mb-1.5">
                      <span>{book.categoryName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{book.callNumber}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{book.publishYear}</span>
                    </div>
                    <h2
                      id="book-detail-title"
                      className="font-editorial text-2xl sm:text-3xl font-semibold text-[#1C1917] leading-tight"
                    >
                      {book.title}
                    </h2>
                    <p className="text-sm text-[#57534E] mt-1">Oleh {book.author}</p>
                  </div>

                  <p className="text-sm text-[#292524] leading-relaxed">{book.synopsis}</p>

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#E5E0D8]">
                    <div className="flex items-center gap-2 text-sm font-medium">
                      {book.availableCopies > 0 ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-[#14532D]" />
                          <span className="text-[#14532D] tabular-nums">
                            Tersedia {book.availableCopies} dari {book.totalCopies} eksemplar
                          </span>
                        </>
                      ) : (
                        <>
                          <Clock className="w-4 h-4 text-[#B45309]" />
                          <span className="text-[#B45309] tabular-nums">
                            Semua eksemplar sedang dipinjam atau perbaikan ({book.totalCopies} total)
                          </span>
                        </>
                      )}
                    </div>

                    {isStaff && book.availableCopies > 0 && onBorrowBook && (
                      <button
                        type="button"
                        onClick={() => onBorrowBook(book.id)}
                        className="px-4 py-2 text-xs font-medium text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172E6E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Catat Peminjaman
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Accession Metadata Grid */}
              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-[#E5E0D8] text-sm">
                <div>
                  <dt className="text-xs text-[#78716C]">ISBN</dt>
                  <dd className="font-mono text-xs text-[#1C1917] mt-1 tabular-nums">{book.isbn}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#78716C]">Penerbit</dt>
                  <dd className="text-[#1C1917] mt-1">{book.publisher}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#78716C]">Ketebalan &amp; Bahasa</dt>
                  <dd className="text-[#1C1917] mt-1 tabular-nums">
                    {book.pages} hlm · {book.language}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#78716C]">Total Peminjaman</dt>
                  <dd className="font-mono text-xs text-[#1C1917] mt-1 tabular-nums">
                    {book.totalLoansCount} kali dipinjam
                  </dd>
                </div>
              </dl>

              {/* Real-time book_copies table */}
              <div>
                <h3 className="text-sm font-semibold text-[#1C1917] mb-3 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#57534E]" />
                  Daftar Eksemplar Fisik
                </h3>
                <div className="border border-[#E5E0D8] rounded-lg overflow-hidden">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#FBF9F5] border-b border-[#E5E0D8] text-xs text-[#57534E]">
                      <tr>
                        <th className="py-2.5 px-4 font-medium">Kode Eksemplar</th>
                        <th className="py-2.5 px-4 font-medium">Lokasi Rak</th>
                        <th className="py-2.5 px-4 font-medium">Kondisi</th>
                        <th className="py-2.5 px-4 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E0D8]">
                      {(book.copies ?? []).map((copy) => (
                        <tr key={copy.id} className="hover:bg-[#FBF9F5]/60">
                          <td className="py-2.5 px-4 font-mono text-xs text-[#1C1917] tabular-nums">
                            {copy.copyCode}
                          </td>
                          <td className="py-2.5 px-4 text-[#292524]">{copy.shelfLocation}</td>
                          <td className="py-2.5 px-4 text-[#57534E]">{copy.condition}</td>
                          <td className="py-2.5 px-4">
                            {copy.status === 'available' && (
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#14532D]">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Tersedia
                              </span>
                            )}
                            {copy.status === 'borrowed' && (
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B45309]">
                                <Clock className="w-3.5 h-3.5" />
                                Dipinjam
                              </span>
                            )}
                            {copy.status === 'maintenance' && (
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E]">
                                <Wrench className="w-3.5 h-3.5" />
                                Perbaikan
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
