import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Clock, Search, Sparkles } from 'lucide-react';
import { ApiError, api } from '../lib/api';
import { getCoverImage } from '../lib/covers';
import type { AiSearchResponse } from '../types';

interface AiAssistantViewProps {
  onSelectBook: (bookId: string) => void;
  onFallbackToStandardSearch: (query: string) => void;
}

const EXAMPLE_PROMPTS = [
  'Buku tentang algoritma atau matematika diskrit yang sedang tersedia',
  'Novel sastra Indonesia terpopuler di perpustakaan',
  'Referensi astronomi atau tata surya untuk praktikum sains',
  'Buku sejarah rempah dan arsip naskah Nusantara',
];

const SORT_LABELS: Record<string, string> = {
  popular: 'Terpopuler',
  newest: 'Tahun Terbaru',
  title_asc: 'Judul A–Z',
  title_desc: 'Judul Z–A',
};

export function AiAssistantView({
  onSelectBook,
  onFallbackToStandardSearch,
}: AiAssistantViewProps) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<AiSearchResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fallbackQuery, setFallbackQuery] = useState<string | null>(null);

  async function runAiSearch(text: string) {
    const clean = text.trim();
    if (!clean) return;
    setLoading(true);
    setErrorMsg(null);
    setFallbackQuery(null);
    try {
      const res = await api.aiSearch(clean);
      setResponse(res);
    } catch (err) {
      setResponse(null);
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
        const payload = err.payload as { fallbackQuery?: string } | undefined;
        setFallbackQuery(payload?.fallbackQuery ?? clean);
      } else {
        setErrorMsg('Layanan AI tidak merespons. Gunakan pencarian katalog standar.');
        setFallbackQuery(clean);
      }
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    runAiSearch(query);
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div className="bg-white border border-[#E5E0D8] rounded-xl p-6 sm:p-8 space-y-5">
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-widest text-[#78716C] font-medium">
            Pencarian Bahasa Alami · Terverifikasi Katalog
          </p>
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#1C1917]">
            Asisten Pencarian Koleksi
          </h1>
          <p className="text-sm text-[#57534E] leading-relaxed max-w-2xl">
            Jelaskan topik atau kebutuhan bacaan Anda dalam bahasa sehari-hari. Asisten AI menerjemahkan
            permintaan menjadi filter terstruktur, lalu seluruh daftar buku dan ketersediaan stok diambil
            langsung dari database katalog resmi.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Contoh: Saya cari buku tentang sejarah pelayaran yang masih tersedia..."
            aria-label="Pertanyaan pencarian untuk Asisten AI"
            className="flex-1 px-4 py-3 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#1E3A8A] focus:ring-1 focus:ring-[#1E3A8A]"
          />
          <button
            type="submit"
            disabled={loading || query.trim().length < 2}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172E6E] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {loading ? 'Menganalisis...' : 'Cari dengan AI'}
          </button>
        </form>

        <div className="space-y-2 pt-1">
          <span className="text-xs text-[#78716C] block">Contoh pertanyaan pencarian:</span>
          <div className="flex flex-wrap gap-2">
            {EXAMPLE_PROMPTS.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  setQuery(sample);
                  runAiSearch(sample);
                }}
                className="px-3 py-1.5 text-xs text-[#292524] bg-[#FBF9F5] border border-[#E5E0D8] rounded-md hover:border-[#1E3A8A]/50 transition-colors cursor-pointer text-left"
              >
                {sample}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Error + Graceful Standard Search Fallback */}
      {errorMsg && (
        <div className="bg-white border border-[#E5E0D8] rounded-xl p-6 space-y-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-[#1C1917]">Layanan AI Sedang Tidak Tersedia</h2>
              <p className="text-sm text-[#57534E]">{errorMsg}</p>
            </div>
          </div>
          {fallbackQuery && (
            <button
              type="button"
              onClick={() => onFallbackToStandardSearch(fallbackQuery)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172E6E] transition-colors cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              Lanjutkan dengan Pencarian Katalog Biasa
            </button>
          )}
        </div>
      )}

      {/* Interpreted Filter + Verified Results */}
      {response && (
        <div className="space-y-6">
          <div className="bg-white border border-[#E5E0D8] rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#1E3A8A]">
                Interpretasi Filter Katalog
              </span>
              <span className="text-xs text-[#14532D] inline-flex items-center gap-1 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Terverifikasi Backend ({response.results.length} judul ditemukan)
              </span>
            </div>
            <p className="text-sm text-[#292524]">{response.interpretedFilters.explanation}</p>
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#57534E] pt-2 border-t border-[#E5E0D8]">
              <span>
                Kata kunci:{' '}
                <strong className="text-[#1C1917]">
                  {response.interpretedFilters.keywords || 'Semua'}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Kategori:{' '}
                <strong className="text-[#1C1917]">
                  {response.interpretedFilters.categoryName ?? 'Semua Kategori'}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Ketersediaan:{' '}
                <strong className="text-[#1C1917]">
                  {response.interpretedFilters.onlyAvailable ? 'Hanya Tersedia' : 'Semua Status'}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Urutan:{' '}
                <strong className="text-[#1C1917]">
                  {SORT_LABELS[response.interpretedFilters.sortBy] ?? 'Terpopuler'}
                </strong>
              </span>
            </div>
          </div>

          {response.results.length === 0 ? (
            <div className="bg-white border border-[#E5E0D8] rounded-xl p-10 text-center space-y-3">
              <p className="text-sm text-[#57534E]">
                Tidak ditemukan judul di database katalog yang cocok dengan filter tersebut.
              </p>
              <button
                type="button"
                onClick={() => onFallbackToStandardSearch(query)}
                className="px-4 py-2 text-xs font-medium text-[#1E3A8A] border border-[#1E3A8A]/30 rounded-lg hover:bg-[#1E3A8A]/5 transition-colors cursor-pointer"
              >
                Buka Pencarian Katalog Lengkap
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {response.results.map((book) => (
                <article
                  key={book.id}
                  onClick={() => onSelectBook(book.id)}
                  className="bg-white border border-[#E5E0D8] rounded-xl overflow-hidden hover:border-[#1E3A8A]/50 transition-colors flex gap-4 p-4 cursor-pointer"
                >
                  <img
                    src={getCoverImage(book.coverKey)}
                    alt={`Sampul ${book.title}`}
                    referrerPolicy="no-referrer"
                    className="w-20 h-28 object-cover rounded-md border border-[#E5E0D8] shrink-0"
                  />
                  <div className="flex flex-col justify-between min-w-0 flex-1">
                    <div>
                      <p className="text-xs text-[#78716C] truncate">{book.categoryName}</p>
                      <h3 className="font-editorial text-base font-semibold text-[#1C1917] leading-snug mt-0.5">
                        {book.title}
                      </h3>
                      <p className="text-xs text-[#57534E] mt-0.5">{book.author}</p>
                    </div>
                    <div className="pt-2 flex items-center justify-between text-xs">
                      {book.availableCopies > 0 ? (
                        <span className="inline-flex items-center gap-1 text-[#14532D] font-medium tabular-nums">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Tersedia ({book.availableCopies}/{book.totalCopies})
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#B45309] font-medium tabular-nums">
                          <Clock className="w-3.5 h-3.5" />
                          Dipinjam
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
