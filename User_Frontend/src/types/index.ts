// ─── Auth ─────────────────────────────────────────────────────────────────────

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  avatarUrl?: string;
}

export interface AuthState {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;
}

// ─── Program ──────────────────────────────────────────────────────────────────

export interface Program {
  _id: string;
  name: string;
  description: string;
  imageUrl: string;
  isActive: boolean;
  events: string[] | Event[];
  createdAt: string;
}

// ─── Event ────────────────────────────────────────────────────────────────────

export type AllowedFileType = 'JPEG' | 'PDF' | 'MP3' | 'MP4';
export type EventStatus = 'upcoming' | 'active' | 'grading' | 'completed';

export interface TutorialVideo {
  title: string;
  driveFileId: string;
  order: 1 | 2;
}

export interface Event {
  _id: string;
  programId: string | Program;
  name: string;
  description: string;
  guidelines: string;
  department: string;
  status: EventStatus;
  allowedFileTypes: AllowedFileType[];
  maxFileSizeMB: number;
  tutorialVideos: TutorialVideo[];
  startDate: string;
  endDate: string;
  maxTotalScore: number;
  registrationCount: number;
  submissionCount: number;
  createdAt: string;
}

// ─── Registration ─────────────────────────────────────────────────────────────

export interface RegistrationFormData {
  fullName: string;
  email: string;
  age: number;
  phone: string;
  address: string;
}

export interface Registration {
  _id: string;
  userId: string;
  eventId: string | Event;
  programId: string | Program;
  formData: RegistrationFormData;
  hasAcceptedTerms: boolean;
  registeredAt: string;
}

// ─── Submission ───────────────────────────────────────────────────────────────

export type SubmissionStatus = 'pending_review' | 'under_review' | 'graded';

export interface Submission {
  _id: string;
  userId: string;
  eventId: string;
  registrationId: string;
  driveFileId: string;
  driveWebViewLink: string;
  driveDownloadLink: string;
  originalFileName: string;
  fileType: AllowedFileType;
  fileSizeMB: number;
  status: SubmissionStatus;
  submittedAt: string;
  totalScore?: number;
  finalRank?: number;
}

// ─── Event History (user dashboard) ──────────────────────────────────────────

export interface EventHistoryEntry {
  eventId: Event;
  programId: Program;
  registeredAt: string;
  standing: number | null;
  totalScore: number | null;
}

export interface UserDashboard {
  _id: string;
  fullName: string;
  email: string;
  avatarUrl?: string;
  age: number;
  phone: string;
  address: string;
  eventHistory: EventHistoryEntry[];
}

// ─── API Envelope ─────────────────────────────────────────────────────────────

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}
