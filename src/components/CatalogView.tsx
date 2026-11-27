import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpDown,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Search,
  Sparkles,
} from 'lucide-react';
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
    <div className="space-y-10 m3-view-enter">
      {/* Material You Warm Sage Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between bg-[#F0F3EB] border border-[#DDE4D7] rounded-3xl p-7 sm:p-9">
          <div className="space-y-4">
            <p className="text-xs uppercase tracking-widest text-[#556055] font-medium">
              Katalog Induk Sekolah · Satu Sumber Data Terverifikasi
            </p>
            <h1 className="font-editorial text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold text-[#1C211C] leading-[1.15] [text-wrap:balance]">
              Temukan bacaan tepercaya dan pantau ketersediaan rak secara langsung.
            </h1>
            <p className="text-base text-[#556055] leading-relaxed max-w-2xl">
              Telusuri koleksi sastra, sains, sejarah Nusantara, dan komputasi. Setiap status eksemplar
              terhubung langsung dengan pencatatan sirkulasi petugas perpustakaan.
            </p>
          </div>

          <div className="mt-8 space-y-4">
            <div className="relative group">
              <Search className="w-4 h-4 text-[#556055] group-focus-within:text-[#3A5A40] transition-colors absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Cari judul buku, penulis, ISBN, atau nomor panggil..."
                aria-label="Cari katalog buku"
                className="w-full pl-11 pr-4 py-3.5 text-sm bg-[#FCFDF9] border border-[#DDE4D7] rounded-2xl text-[#1C211C] placeholder:text-[#556055]/80 focus:outline-none focus:border-[#3A5A40] focus:ring-2 focus:ring-[#3A5A40]/15 transition-all"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={onOpenAiAssistant}
                className="group inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-[#1B3120] bg-[#CFE1CF] hover:bg-[#C1D8C1] rounded-2xl whitespace-nowrap shrink-0 cursor-pointer m3-press"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#3A5A40]" />
                <span>Gunakan Asisten Pencarian Bahasa Alami</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>
              <span className="text-xs text-[#556055] tabular-nums">
                Menampilkan {books.length} judul · {totalAvailableCopies} dari {totalCopies} eksemplar tersedia
              </span>
            </div>
          </div>
        </div>

        <div className="group lg:col-span-5 relative rounded-3xl overflow-hidden border border-[#DDE4D7] min-h-[260px] lg:min-h-0 bg-[#E6ECE0]">
          <img
            src={HERO_LIBRARY_IMAGE}
            alt="Ruang baca utama Perpustakaan Digital"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover lg:absolute lg:inset-0 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1C211C]/80 via-[#1C211C]/25 to-transparent flex items-end p-7">
            <div className="text-white space-y-1">
              <p className="text-xs uppercase tracking-widest text-white/80">Layanan Perpustakaan</p>
              <p className="font-editorial text-lg font-medium">
                Senin – Jumat · 07.30 – 15.30 WIB
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Material You Filter & Sort Controls */}
      <section aria-label="Filter dan pengurutan katalog" className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#DDE4D7]">
          {/* Category Segmented Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-3.5 py-2 text-xs font-medium rounded-2xl whitespace-nowrap shrink-0 cursor-pointer m3-press ${
                selectedCategory === 'all'
                  ? 'bg-[#3A5A40] text-white'
                  : 'bg-[#F0F3EB] border border-[#DDE4D7] text-[#556055] hover:bg-[#E6ECE0] hover:text-[#1C211C]'
              }`}
            >
              Semua Kategori
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3.5 py-2 text-xs font-medium rounded-2xl whitespace-nowrap shrink-0 cursor-pointer m3-press ${
                  selectedCategory === cat.id
                    ? 'bg-[#3A5A40] text-white'
                    : 'bg-[#F0F3EB] border border-[#DDE4D7] text-[#556055] hover:bg-[#E6ECE0] hover:text-[#1C211C]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Availability + Sort */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center bg-[#F0F3EB] border border-[#DDE4D7] rounded-2xl p-1 gap-0.5">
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
                  className={`px-3 py-1.5 text-xs font-medium rounded-xl whitespace-nowrap shrink-0 cursor-pointer m3-press ${
                    availability === opt.id
                      ? 'bg-[#FCFDF9] text-[#1B3120] border border-[#DDE4D7]'
                      : 'text-[#556055] hover:text-[#1C211C]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 bg-[#F0F3EB] border border-[#DDE4D7] hover:bg-[#E6ECE0] transition-colors rounded-2xl px-3.5 py-2">
              <ArrowUpDown className="w-3.5 h-3.5 text-[#556055]" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                aria-label="Urutkan katalog"
                className="text-xs font-medium text-[#1C211C] bg-transparent focus:outline-none cursor-pointer"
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
                className="bg-[#F0F3EB] border border-[#DDE4D7] rounded-3xl p-4 space-y-4 animate-pulse"
              >
                <div className="aspect-[3/4] bg-[#E6ECE0] rounded-2xl" />
                <div className="h-4 bg-[#E6ECE0] rounded-lg w-3/4" />
                <div className="h-3 bg-[#E6ECE0] rounded-lg w-1/2" />
              </div>
            ))}
          </div>
        )}

        {error && (
          <div className="bg-[#FCFDF9] border border-[#DDE4D7] rounded-3xl p-8 text-center text-sm text-[#8A5A44]">
            {error}
          </div>
        )}

        {!loading && !error && books.length === 0 && (
          <div className="bg-[#F0F3EB] border border-[#DDE4D7] rounded-3xl p-12 text-center space-y-3">
            <BookOpen className="w-8 h-8 text-[#556055] mx-auto" />
            <h3 className="font-editorial text-lg font-semibold text-[#1C211C]">
              Tidak ada buku yang cocok
            </h3>
            <p className="text-sm text-[#556055] max-w-md mx-auto">
              Coba ubah kata kunci pencarian, pilih kategori lain, atau tampilkan semua status ketersediaan.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setSelectedCategory('all');
                setAvailability('all');
              }}
              className="mt-2 px-5 py-2.5 text-xs font-medium text-white bg-[#3A5A40] rounded-2xl hover:bg-[#2E4933] cursor-pointer m3-press"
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
                className="group bg-[#FCFDF9] hover:bg-[#F0F3EB] border border-[#DDE4D7] hover:border-[#B9C8B6] rounded-3xl p-3 flex flex-col cursor-pointer m3-card"
              >
                <div className="aspect-[3/4] bg-[#E6ECE0] overflow-hidden rounded-2xl border border-[#DDE4D7]">
                  <img
                    src={getCoverImage(book.coverKey)}
                    alt={`Sampul ${book.title}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                  />
                </div>

                <div className="pt-4 px-1.5 pb-1.5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#556055]">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="truncate">{book.categoryName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums shrink-0">{book.publishYear}</span>
                      </div>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#556055] opacity-0 group-hover:opacity-100 group-hover:text-[#3A5A40] transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
                    </div>
                    <h3 className="font-editorial text-base font-semibold text-[#1C211C] leading-snug group-hover:text-[#3A5A40] transition-colors">
                      {book.title}
                    </h3>
                    <p className="text-xs text-[#556055]">{book.author}</p>
                  </div>

                  <div className="pt-3 border-t border-[#DDE4D7] flex items-center justify-between gap-2 text-xs">
                    {book.availableCopies > 0 ? (
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#3A5A40] tabular-nums">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        Tersedia ({book.availableCopies}/{book.totalCopies})
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#8A5A44] tabular-nums">
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        Dipinjam (0/{book.totalCopies})
                      </span>
                    )}
                    <span className="font-mono text-[11px] text-[#556055] tabular-nums">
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
