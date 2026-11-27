import { useState, type FormEvent } from 'react';
import { AlertCircle, ArrowUpRight, CheckCircle2, Clock, Search, Sparkles } from 'lucide-react';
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
    <div className="max-w-5xl mx-auto space-y-8 m3-view-enter">
      <div className="bg-[#F0F3EB] border border-[#DDE4D7] rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-widest text-[#556055] font-medium">
            Pencarian Bahasa Alami · Terverifikasi Katalog
          </p>
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#1C211C]">
            Asisten Pencarian Koleksi
          </h1>
          <p className="text-sm text-[#556055] leading-relaxed max-w-2xl">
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
            className="flex-1 px-4 py-3.5 text-sm bg-[#FCFDF9] border border-[#DDE4D7] rounded-2xl text-[#1C211C] placeholder:text-[#556055]/80 focus:outline-none focus:border-[#3A5A40] focus:ring-2 focus:ring-[#3A5A40]/15 transition-all"
          />
          <button
            type="submit"
            disabled={loading || query.trim().length < 2}
            className="inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-medium text-white bg-[#3A5A40] rounded-2xl hover:bg-[#2E4933] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer m3-press"
          >
            <Sparkles className="w-4 h-4" />
            {loading ? 'Menganalisis...' : 'Cari dengan AI'}
          </button>
        </form>

        <div className="space-y-2 pt-1">
          <span className="text-xs text-[#556055] block">Contoh pertanyaan pencarian:</span>
          <div className="flex flex-wrap gap-2">
            {EXAMPLE_PROMPTS.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  setQuery(sample);
                  runAiSearch(sample);
                }}
                className="px-3.5 py-2 text-xs text-[#1C211C] bg-[#FCFDF9] border border-[#DDE4D7] rounded-2xl hover:bg-[#CFE1CF] hover:text-[#1B3120] hover:border-[#B9C8B6] cursor-pointer text-left m3-press"
              >
                {sample}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Error + Graceful Standard Search Fallback */}
      {errorMsg && (
        <div className="bg-[#FCFDF9] border border-[#DDE4D7] rounded-3xl p-6 space-y-4 m3-view-enter">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-[#8A5A44] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-[#1C211C]">Layanan AI Sedang Tidak Tersedia</h2>
              <p className="text-sm text-[#556055]">{errorMsg}</p>
            </div>
          </div>
          {fallbackQuery && (
            <button
              type="button"
              onClick={() => onFallbackToStandardSearch(fallbackQuery)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-[#3A5A40] rounded-2xl hover:bg-[#2E4933] cursor-pointer m3-press"
            >
              <Search className="w-3.5 h-3.5" />
              Lanjutkan dengan Pencarian Katalog Biasa
            </button>
          )}
        </div>
      )}

      {/* Interpreted Filter + Verified Results */}
      {response && (
        <div className="space-y-6 m3-view-enter">
          <div className="bg-[#E6ECE0] border border-[#DDE4D7] rounded-3xl p-6 space-y-3">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#1B3120]">
                Interpretasi Filter Katalog
              </span>
              <span className="text-xs text-[#3A5A40] inline-flex items-center gap-1.5 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Terverifikasi Backend ({response.results.length} judul ditemukan)
              </span>
            </div>
            <p className="text-sm text-[#1C211C]">{response.interpretedFilters.explanation}</p>
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#556055] pt-2 border-t border-[#D2DCCB]">
              <span>
                Kata kunci:{' '}
                <strong className="text-[#1C211C]">
                  {response.interpretedFilters.keywords || 'Semua'}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Kategori:{' '}
                <strong className="text-[#1C211C]">
                  {response.interpretedFilters.categoryName ?? 'Semua Kategori'}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Ketersediaan:{' '}
                <strong className="text-[#1C211C]">
                  {response.interpretedFilters.onlyAvailable ? 'Hanya Tersedia' : 'Semua Status'}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Urutan:{' '}
                <strong className="text-[#1C211C]">
                  {SORT_LABELS[response.interpretedFilters.sortBy] ?? 'Terpopuler'}
                </strong>
              </span>
            </div>
          </div>

          {response.results.length === 0 ? (
            <div className="bg-[#F0F3EB] border border-[#DDE4D7] rounded-3xl p-10 text-center space-y-3">
              <p className="text-sm text-[#556055]">
                Tidak ditemukan judul di database katalog yang cocok dengan filter tersebut.
              </p>
              <button
                type="button"
                onClick={() => onFallbackToStandardSearch(query)}
                className="px-4 py-2 text-xs font-medium text-[#1B3120] bg-[#CFE1CF] rounded-2xl hover:bg-[#C1D8C1] cursor-pointer m3-press"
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
                  className="group bg-[#FCFDF9] hover:bg-[#F0F3EB] border border-[#DDE4D7] hover:border-[#B9C8B6] rounded-3xl overflow-hidden flex gap-4 p-4 cursor-pointer m3-card"
                >
                  <img
                    src={getCoverImage(book.coverKey)}
                    alt={`Sampul ${book.title}`}
                    referrerPolicy="no-referrer"
                    className="w-20 h-28 object-cover rounded-2xl border border-[#DDE4D7] shrink-0 transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="flex flex-col justify-between min-w-0 flex-1">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs text-[#556055] truncate">{book.categoryName}</p>
                        <ArrowUpRight className="w-3.5 h-3.5 text-[#556055] opacity-0 group-hover:opacity-100 group-hover:text-[#3A5A40] transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
                      </div>
                      <h3 className="font-editorial text-base font-semibold text-[#1C211C] group-hover:text-[#3A5A40] leading-snug mt-0.5 transition-colors">
                        {book.title}
                      </h3>
                      <p className="text-xs text-[#556055] mt-0.5">{book.author}</p>
                    </div>
                    <div className="pt-2 flex items-center justify-between text-xs">
                      {book.availableCopies > 0 ? (
                        <span className="inline-flex items-center gap-1 text-[#3A5A40] font-medium tabular-nums">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Tersedia ({book.availableCopies}/{book.totalCopies})
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#8A5A44] font-medium tabular-nums">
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
