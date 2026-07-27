// ─── JWT Payload Types ────────────────────────────────────────────────────────

export interface UserJWTPayload {
  sub: string;          // MongoDB ObjectId string
  role: 'user';
  email: string;
  iat: number;
  exp: number;
}

export interface JudgeJWTPayload {
  sub: string;          // MongoDB ObjectId string
  judgeId: string;      // human-readable ID e.g. "JDG-2025-001"
  role: 'judge';
  department: string;
  iat: number;
  exp: number;
}

export interface AdminJWTPayload {
  sub: 'admin';
  role: 'admin';
  iat: number;
  exp: number;
}

export type JWTPayload = UserJWTPayload | JudgeJWTPayload | AdminJWTPayload;

// ─── API Response Envelope ────────────────────────────────────────────────────

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

// ─── Pagination ───────────────────────────────────────────────────────────────

export interface PaginationQuery {
  page?: number;
  limit?: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ─── File Upload ──────────────────────────────────────────────────────────────

export interface DriveUploadResult {
  driveFileId: string;
  driveWebViewLink: string;
  driveDownloadLink: string;
  originalFileName: string;
  fileSizeMB: number;
}
