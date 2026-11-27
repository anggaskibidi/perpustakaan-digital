import { GoogleGenAI, Type } from '@google/genai';
import type { Category } from '../src/types.ts';

export interface ParsedCatalogIntent {
  keywords: string;
  categoryId: string | null;
  onlyAvailable: boolean;
  sortBy: 'popular' | 'newest' | 'title_asc' | 'title_desc';
  explanation: string;
}

export class AiServiceUnavailableError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 503) {
    super(message);
    this.name = 'AiServiceUnavailableError';
    this.statusCode = statusCode;
  }
}

export async function interpretCatalogQuery(
  userQuery: string,
  categories: Category[]
): Promise<ParsedCatalogIntent> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new AiServiceUnavailableError(
      'Layanan Asisten AI belum diaktifkan pada server (GEMINI_API_KEY belum tersedia). Gunakan pencarian katalog standar di bawah ini.',
      503
    );
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const categoryGuide = categories
    .map((c) => `- id: "${c.id}", nama: "${c.name}", cakupan: "${c.description}"`)
    .join('\n');

  const systemInstruction = `Anda adalah asisten pustakawan untuk Perpustakaan Digital sekolah.
Tugas Anda HANYA menerjemahkan permintaan pencarian bahasa alami pengguna menjadi filter katalog terstruktur.
Aturan ketat:
1. JANGAN pernah mengarang judul buku, nama pengarang, nomor ISBN, atau jumlah stok.
2. Pilih categoryId yang paling cocok dari daftar berikut atau null jika lintas kategori:
${categoryGuide}
3. Ekstrak kata kunci pencarian singkat (keywords) dalam bahasa Indonesia yang relevan untuk dicocokkan dengan judul/penulis/sinopsis katalog (kosongkan "" jika pengguna hanya meminta berdasarkan kategori/popularitas/terbaru).
4. Set onlyAvailable=true jika pengguna secara eksplisit meminta buku yang tersedia/bisa dipinjam sekarang.
5. Pilih sortBy di antara: "popular", "newest", "title_asc", "title_desc".
6. Berikan explanation singkat (1 kalimat bahasa Indonesia) yang menjelaskan bagaimana permintaan ditafsirkan menjadi filter pencarian.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: userQuery,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            keywords: {
              type: Type.STRING,
              description: 'Kata kunci ringkas untuk pencarian teks katalog, atau string kosong jika umum.',
            },
            categoryId: {
              type: Type.STRING,
              nullable: true,
              description: 'ID kategori yang cocok dari daftar, atau null jika semua kategori.',
            },
            onlyAvailable: {
              type: Type.BOOLEAN,
              description: 'True jika hanya mencari eksemplar yang sedang tersedia.',
            },
            sortBy: {
              type: Type.STRING,
              description: 'Salah satu dari: popular, newest, title_asc, title_desc.',
            },
            explanation: {
              type: Type.STRING,
              description: 'Penjelasan singkat 1 kalimat tentang interpretasi filter.',
            },
          },
          required: ['keywords', 'onlyAvailable', 'sortBy', 'explanation'],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      throw new AiServiceUnavailableError('Asisten AI tidak mengembalikan hasil interpretasi.', 502);
    }

    const parsed = JSON.parse(rawText) as Partial<ParsedCatalogIntent>;
    const validCategory = categories.find((c) => c.id === parsed.categoryId)?.id ?? null;
    const allowedSorts = ['popular', 'newest', 'title_asc', 'title_desc'] as const;
    const sortBy = allowedSorts.includes(parsed.sortBy as (typeof allowedSorts)[number])
      ? (parsed.sortBy as ParsedCatalogIntent['sortBy'])
      : 'popular';

    return {
      keywords: typeof parsed.keywords === 'string' ? parsed.keywords.trim() : '',
      categoryId: validCategory,
      onlyAvailable: Boolean(parsed.onlyAvailable),
      sortBy,
      explanation:
        typeof parsed.explanation === 'string' && parsed.explanation.trim()
          ? parsed.explanation.trim()
          : 'Menampilkan hasil katalog terverifikasi sesuai permintaan Anda.',
    };
  } catch (err) {
    if (err instanceof AiServiceUnavailableError) {
      throw err;
    }
    const message = err instanceof Error ? err.message : 'Gagal menghubungi layanan AI.';
    throw new AiServiceUnavailableError(
      `Layanan Asisten AI mengalami kendala sementara (${message}). Silakan gunakan pencarian katalog standar.`,
      502
    );
  }
}
