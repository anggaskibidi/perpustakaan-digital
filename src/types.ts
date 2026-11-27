export type UserRole = 'admin' | 'petugas' | 'guru' | 'siswa';

export type CopyStatus = 'available' | 'borrowed' | 'maintenance';
export type LoanStatus = 'active' | 'returned' | 'overdue';
export type CoverKey = 'fiction' | 'science' | 'history' | 'computing';

export interface UserSession {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  memberId?: string;
  memberCode?: string;
  classOrDept?: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  isbn: string;
  callNumber: string;
  publisher: string;
  publishYear: number;
  pages: number;
  language: string;
  categoryId: string;
  synopsis: string;
  coverKey: CoverKey;
  totalLoansCount: number;
  createdAt: string;
}

export interface BookCopy {
  id: string;
  bookId: string;
  copyCode: string;
  shelfLocation: string;
  condition: 'Baik' | 'Cukup' | 'Perbaikan';
  status: CopyStatus;
}

export interface BookWithAvailability extends Book {
  categoryName: string;
  categorySlug: string;
  totalCopies: number;
  availableCopies: number;
  copies?: BookCopy[];
}

export interface Member {
  id: string;
  userId?: string;
  memberCode: string;
  fullName: string;
  memberType: 'siswa' | 'guru';
  classOrDept: string;
  email: string;
  status: 'active' | 'suspended';
  activeLoansCount?: number;
}

export interface LoanRecord {
  id: string;
  loanCode: string;
  memberId: string;
  memberName: string;
  memberCode: string;
  memberClassOrDept: string;
  bookId: string;
  bookTitle: string;
  bookCallNumber: string;
  bookCopyId: string;
  copyCode: string;
  issuedByName: string;
  loanDate: string;
  dueDate: string;
  returnDate: string | null;
  status: LoanStatus;
  notes?: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  targetType: 'book' | 'copy' | 'loan' | 'member' | 'backup';
  targetSummary: string;
}

export interface LibrarySummaryReport {
  totalTitles: number;
  totalCopies: number;
  availableCopies: number;
  borrowedCopies: number;
  maintenanceCopies: number;
  activeLoans: number;
  overdueLoans: number;
  totalMembers: number;
  topBorrowedBooks: Array<{
    id: string;
    title: string;
    author: string;
    totalLoansCount: number;
    availableCopies: number;
    totalCopies: number;
  }>;
  categoryBreakdown: Array<{
    categoryId: string;
    categoryName: string;
    titlesCount: number;
    copiesCount: number;
  }>;
}

export interface AiSearchResponse {
  interpretedFilters: {
    keywords: string;
    categoryId: string | null;
    categoryName: string | null;
    onlyAvailable: boolean;
    sortBy: 'popular' | 'newest' | 'title_asc' | 'title_desc';
    explanation: string;
  };
  results: BookWithAvailability[];
  verifiedByBackend: boolean;
}
