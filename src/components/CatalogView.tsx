import { useEffect, useState } from 'react';
import { ArrowUpDown, BookOpen, CheckCircle2, Clock, Search, Sparkles } from 'lucide-react';
import { api } from '../lib/api';
import { getCoverImage, HERO_LIBRARY_IMAGE } from '../lib/covers';
import type { BookWithAvailability, Category } from '../types';

interface CatalogViewProps {
  categories: Category[];
  initialSearchQuery?: string;
  onSelectBook: (bookId: string) => void;
  onOpenAiAssistant: () => void;
  refreshTrigger: number;
}

export function CatalogView({
  categories,
  initialSearchQuery = '',
  onSelectBook,
  onOpenAiAssistant,
  refreshTrigger,
}: CatalogViewProps) {
  const [searchInput, setSearchInput] = useState(initialSearchQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialSearchQuery);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [availability, setAvailability] = useState<'all' | 'available' | 'unavailable'>('all');
  const [sortBy, setSortBy] = useState<'popular' | 'newest' | 'title_asc' | 'title_desc'>('popular');
  const [books, setBooks] = useState<BookWithAvailability[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSearchInput(initialSearchQuery);
    setDebouncedQuery(initialSearchQuery);
  }, [initialSearchQuery]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(searchInput), 200);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    api
      .getCatalog({
        q: debouncedQuery,
        categoryId: selectedCategory,
        availability,
        sort: sortBy,
      })
      .then((res) => {
        if (!cancelled) setBooks(res.books);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Gagal memuat katalog.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, selectedCategory, availability, sortBy, refreshTrigger]);

  const totalAvailableCopies = books.reduce((sum, b) => sum + b.availableCopies, 0);
  const totalCopies = books.reduce((sum, b) => sum + b.totalCopies, 0);

  return (
    <div className="space-y-10">
      {/* Editorial Split Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between bg-white border border-[#E5E0D8] rounded-xl p-7 sm:p-9">
          <div className="space-y-4">
            <p className="text-xs uppercase tracking-widest text-[#78716C] font-medium">
              Katalog Induk Sekolah · Satu Sumber Data Terverifikasi
            </p>
            <h1 className="font-editorial text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold text-[#1C1917] leading-[1.15] [text-wrap:balance]">
              Temukan bacaan tepercaya dan pantau ketersediaan rak secara langsung.
            </h1>
            <p className="text-base text-[#57534E] leading-relaxed max-w-2xl">
              Telusuri koleksi sastra, sains, sejarah Nusantara, dan komputasi. Setiap status eksemplar
              terhubung langsung dengan pencatatan sirkulasi petugas perpustakaan.
            </p>
          </div>

          <div className="mt-8 space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Cari judul buku, penulis, ISBN, atau nomor panggil..."
                aria-label="Cari katalog buku"
                className="w-full pl-10 pr-4 py-3 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#1E3A8A] focus:ring-1 focus:ring-[#1E3A8A]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={onOpenAiAssistant}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#1E3A8A] bg-[#1E3A8A]/8 hover:bg-[#1E3A8A]/14 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Gunakan Asisten Pencarian Bahasa Alami
              </button>
              <span className="text-xs text-[#78716C] tabular-nums">
                Menampilkan {books.length} judul · {totalAvailableCopies} dari {totalCopies} eksemplar tersedia
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 relative rounded-xl overflow-hidden border border-[#E5E0D8] min-h-[260px] lg:min-h-0 bg-[#EBE6DF]">
          <img
            src={HERO_LIBRARY_IMAGE}
            alt="Ruang baca utama Perpustakaan Digital"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover lg:absolute lg:inset-0"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent flex items-end p-6">
            <div className="text-white space-y-1">
              <p className="text-xs uppercase tracking-widest text-white/80">Layanan Perpustakaan</p>
              <p className="font-editorial text-lg font-medium">
                Senin – Jumat · 07.30 – 15.30 WIB
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Filter & Sort Controls */}
      <section aria-label="Filter dan pengurutan katalog" className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#E5E0D8]">
          {/* Category Segmented Buttons */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-[#1E3A8A] text-white'
                  : 'bg-white border border-[#E5E0D8] text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              Semua Kategori
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-[#1E3A8A] text-white'
                    : 'bg-white border border-[#E5E0D8] text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Availability + Sort */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center bg-white border border-[#E5E0D8] rounded-lg p-0.5">
              {(
                [
                  { id: 'all', label: 'Semua' },
                  { id: 'available', label: 'Tersedia' },
                  { id: 'unavailable', label: 'Kosong' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAvailability(opt.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    availability === opt.id
                      ? 'bg-[#F3EFE8] text-[#1C1917]'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 bg-white border border-[#E5E0D8] rounded-lg px-3 py-1.5">
              <ArrowUpDown className="w-3.5 h-3.5 text-[#78716C]" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                aria-label="Urutkan katalog"
                className="text-xs font-medium text-[#1C1917] bg-transparent focus:outline-none cursor-pointer"
              >
                <option value="popular">Urutkan: Terpopuler</option>
                <option value="newest">Urutkan: Tahun Terbaru</option>
                <option value="title_asc">Urutkan: Judul A–Z</option>
                <option value="title_desc">Urutkan: Judul Z–A</option>
              </select>
            </div>
          </div>
        </div>

        {/* Catalog Grid */}
        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="bg-white border border-[#E5E0D8] rounded-xl p-4 space-y-4 animate-pulse"
              >
                <div className="aspect-[3/4] bg-[#EBE6DF] rounded-lg" />
                <div className="h-4 bg-[#EBE6DF] rounded w-3/4" />
                <div className="h-3 bg-[#EBE6DF] rounded w-1/2" />
              </div>
            ))}
          </div>
        )}

        {error && (
          <div className="bg-white border border-[#E5E0D8] rounded-xl p-8 text-center text-sm text-[#B91C1C]">
            {error}
          </div>
        )}

        {!loading && !error && books.length === 0 && (
          <div className="bg-white border border-[#E5E0D8] rounded-xl p-12 text-center space-y-3">
            <BookOpen className="w-8 h-8 text-[#78716C] mx-auto" />
            <h3 className="font-editorial text-lg font-semibold text-[#1C1917]">
              Tidak ada buku yang cocok
            </h3>
            <p className="text-sm text-[#57534E] max-w-md mx-auto">
              Coba ubah kata kunci pencarian, pilih kategori lain, atau tampilkan semua status ketersediaan.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setSelectedCategory('all');
                setAvailability('all');
              }}
              className="mt-2 px-4 py-2 text-xs font-medium text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172E6E] transition-colors cursor-pointer"
            >
              Reset Filter Katalog
            </button>
          </div>
        )}

        {!loading && !error && books.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {books.map((book) => (
              <article
                key={book.id}
                onClick={() => onSelectBook(book.id)}
                className="group bg-white border border-[#E5E0D8] rounded-xl overflow-hidden hover:border-[#1E3A8A]/50 transition-colors flex flex-col cursor-pointer"
              >
                <div className="aspect-[3/4] bg-[#F3EFE8] overflow-hidden border-b border-[#E5E0D8]">
                  <img
                    src={getCoverImage(book.coverKey)}
                    alt={`Sampul ${book.title}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                  />
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs text-[#78716C]">
                      <span className="truncate">{book.categoryName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums shrink-0">{book.publishYear}</span>
                    </div>
                    <h3 className="font-editorial text-base font-semibold text-[#1C1917] leading-snug group-hover:text-[#1E3A8A] transition-colors">
                      {book.title}
                    </h3>
                    <p className="text-xs text-[#57534E]">{book.author}</p>
                  </div>

                  <div className="pt-3 border-t border-[#E5E0D8] flex items-center justify-between gap-2 text-xs">
                    {book.availableCopies > 0 ? (
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#14532D] tabular-nums">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        Tersedia ({book.availableCopies}/{book.totalCopies})
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#B45309] tabular-nums">
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        Dipinjam (0/{book.totalCopies})
                      </span>
                    )}
                    <span className="font-mono text-[11px] text-[#78716C] tabular-nums">
                      {book.callNumber}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
