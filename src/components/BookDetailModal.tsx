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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C211C]/45 backdrop-blur-[2px] p-4 overflow-y-auto m3-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-detail-title"
    >
      <div className="bg-[#FCFDF9] border border-[#DDE4D7] rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-lg m3-modal-panel">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#DDE4D7]">
          <span className="text-xs uppercase tracking-widest text-[#556055] font-medium">
            Detail Bibliografi &amp; Eksemplar
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail buku"
            className="p-2 text-[#556055] hover:text-[#1C211C] rounded-xl hover:bg-[#E6ECE0] cursor-pointer m3-press"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 sm:p-7">
          {loading && (
            <div className="py-12 text-center text-sm text-[#556055]">
              Memuat data katalog dari server...
            </div>
          )}

          {error && <div className="py-8 text-center text-sm text-[#8A5A44]">{error}</div>}

          {!loading && !error && book && (
            <div className="space-y-7">
              <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-6 items-start">
                <div className="aspect-[3/4] w-full max-w-[180px] rounded-2xl overflow-hidden border border-[#DDE4D7] bg-[#E6ECE0] relative">
                  <img
                    src={getCoverImage(book.coverKey)}
                    alt={`Sampul ${book.title}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="space-y-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#556055] mb-1.5">
                      <span>{book.categoryName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{book.callNumber}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{book.publishYear}</span>
                    </div>
                    <h2
                      id="book-detail-title"
                      className="font-editorial text-2xl sm:text-3xl font-semibold text-[#1C211C] leading-tight"
                    >
                      {book.title}
                    </h2>
                    <p className="text-sm text-[#556055] mt-1">Oleh {book.author}</p>
                  </div>

                  <p className="text-sm text-[#1C211C]/90 leading-relaxed">{book.synopsis}</p>

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#DDE4D7]">
                    <div className="flex items-center gap-2 text-sm font-medium">
                      {book.availableCopies > 0 ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-[#3A5A40]" />
                          <span className="text-[#3A5A40] tabular-nums">
                            Tersedia {book.availableCopies} dari {book.totalCopies} eksemplar
                          </span>
                        </>
                      ) : (
                        <>
                          <Clock className="w-4 h-4 text-[#8A5A44]" />
                          <span className="text-[#8A5A44] tabular-nums">
                            Semua eksemplar sedang dipinjam atau perbaikan ({book.totalCopies} total)
                          </span>
                        </>
                      )}
                    </div>

                    {isStaff && book.availableCopies > 0 && onBorrowBook && (
                      <button
                        type="button"
                        onClick={() => onBorrowBook(book.id)}
                        className="px-4 py-2 text-xs font-medium text-white bg-[#3A5A40] rounded-2xl hover:bg-[#2E4933] whitespace-nowrap shrink-0 cursor-pointer m3-press"
                      >
                        Catat Peminjaman
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Accession Metadata Grid */}
              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-[#F0F3EB] border border-[#DDE4D7] rounded-2xl text-sm">
                <div>
                  <dt className="text-xs text-[#556055]">ISBN</dt>
                  <dd className="font-mono text-xs text-[#1C211C] mt-1 tabular-nums">{book.isbn}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#556055]">Penerbit</dt>
                  <dd className="text-[#1C211C] mt-1">{book.publisher}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#556055]">Ketebalan &amp; Bahasa</dt>
                  <dd className="text-[#1C211C] mt-1 tabular-nums">
                    {book.pages} hlm · {book.language}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#556055]">Total Peminjaman</dt>
                  <dd className="font-mono text-xs text-[#1C211C] mt-1 tabular-nums">
                    {book.totalLoansCount} kali dipinjam
                  </dd>
                </div>
              </dl>

              {/* Real-time book_copies table */}
              <div>
                <h3 className="text-sm font-semibold text-[#1C211C] mb-3 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#3A5A40]" />
                  Daftar Eksemplar Fisik
                </h3>
                <div className="border border-[#DDE4D7] rounded-2xl overflow-hidden">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#F0F3EB] border-b border-[#DDE4D7] text-xs text-[#556055]">
                      <tr>
                        <th className="py-2.5 px-4 font-medium">Kode Eksemplar</th>
                        <th className="py-2.5 px-4 font-medium">Lokasi Rak</th>
                        <th className="py-2.5 px-4 font-medium">Kondisi</th>
                        <th className="py-2.5 px-4 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DDE4D7]">
                      {(book.copies ?? []).map((copy) => (
                        <tr key={copy.id} className="hover:bg-[#F0F3EB]/70 transition-colors">
                          <td className="py-2.5 px-4 font-mono text-xs text-[#1C211C] tabular-nums">
                            {copy.copyCode}
                          </td>
                          <td className="py-2.5 px-4 text-[#1C211C]">{copy.shelfLocation}</td>
                          <td className="py-2.5 px-4 text-[#556055]">{copy.condition}</td>
                          <td className="py-2.5 px-4">
                            {copy.status === 'available' && (
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3A5A40]">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Tersedia
                              </span>
                            )}
                            {copy.status === 'borrowed' && (
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8A5A44]">
                                <Clock className="w-3.5 h-3.5" />
                                Dipinjam
                              </span>
                            )}
                            {copy.status === 'maintenance' && (
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#556055]">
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
