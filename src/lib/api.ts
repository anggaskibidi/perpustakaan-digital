import type {
  AiSearchResponse,
  AuditLogEntry,
  BookWithAvailability,
  Category,
  LibrarySummaryReport,
  LoanRecord,
  Member,
  UserSession,
} from '../types';

const TOKEN_STORAGE_KEY = 'perpustakaan_digital_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null) {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export class ApiError extends Error {
  status: number;
  payload?: unknown;
  constructor(message: string, status: number, payload?: unknown) {
    super(message);
    this.status = status;
    this.payload = payload;
  }
}

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(path, { ...options, headers });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;

  if (!res.ok) {
    const msg =
      typeof data.error === 'string'
        ? data.error
        : `Permintaan gagal dengan kode status ${res.status}.`;
    throw new ApiError(msg, res.status, data);
  }

  return data as T;
}

export const api = {
  login: (email: string, password: string) =>
    apiFetch<{ token: string; user: UserSession }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  me: () => apiFetch<{ user: UserSession }>('/api/auth/me'),

  getCategories: () => apiFetch<{ categories: Category[] }>('/api/categories'),

  getCatalog: (params: {
    q?: string;
    categoryId?: string;
    availability?: string;
    sort?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params.q) qs.set('q', params.q);
    if (params.categoryId && params.categoryId !== 'all') qs.set('categoryId', params.categoryId);
    if (params.availability && params.availability !== 'all') {
      qs.set('availability', params.availability);
    }
    if (params.sort) qs.set('sort', params.sort);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiFetch<{ books: BookWithAvailability[]; total: number }>(`/api/catalog${suffix}`);
  },

  getBookDetail: (id: string) =>
    apiFetch<{ book: BookWithAvailability }>(`/api/catalog/${encodeURIComponent(id)}`),

  aiSearch: (query: string) =>
    apiFetch<AiSearchResponse>('/api/ai/search', {
      method: 'POST',
      body: JSON.stringify({ query }),
    }),

  getMyLoans: () => apiFetch<{ loans: LoanRecord[] }>('/api/my-loans'),

  getAllLoans: () => apiFetch<{ loans: LoanRecord[] }>('/api/loans'),

  createLoan: (payload: {
    memberId: string;
    bookId: string;
    copyId?: string;
    dueDays?: number;
    notes?: string;
  }) =>
    apiFetch<{ loan: LoanRecord }>('/api/loans', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  returnLoan: (loanId: string) =>
    apiFetch<{ loan: LoanRecord }>(`/api/loans/${encodeURIComponent(loanId)}/return`, {
      method: 'POST',
    }),

  getMembers: () => apiFetch<{ members: Member[] }>('/api/members'),

  createMember: (payload: {
    fullName: string;
    memberType: 'siswa' | 'guru';
    classOrDept: string;
    email: string;
  }) =>
    apiFetch<{ member: Member }>('/api/members', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  createBook: (payload: {
    title: string;
    author: string;
    isbn: string;
    callNumber: string;
    publisher: string;
    publishYear: number;
    pages: number;
    categoryId: string;
    synopsis: string;
    coverKey: string;
    initialCopies: number;
    shelfLocation: string;
  }) =>
    apiFetch<{ book: BookWithAvailability }>('/api/books', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  addCopy: (bookId: string, shelfLocation: string, condition: 'Baik' | 'Cukup' | 'Perbaikan') =>
    apiFetch<{ book: BookWithAvailability }>(`/api/books/${encodeURIComponent(bookId)}/copies`, {
      method: 'POST',
      body: JSON.stringify({ shelfLocation, condition }),
    }),

  getReportSummary: () => apiFetch<{ report: LibrarySummaryReport }>('/api/reports/summary'),

  getAuditLogs: () => apiFetch<{ logs: AuditLogEntry[] }>('/api/audit-logs'),

  exportBackup: () => apiFetch<{ snapshot: unknown }>('/api/backup/export'),

  restoreBackup: (snapshot: unknown) =>
    apiFetch<{ ok: boolean; restoredCounts: Record<string, number> }>('/api/backup/restore', {
      method: 'POST',
      body: JSON.stringify({ snapshot }),
    }),
};
