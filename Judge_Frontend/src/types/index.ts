// ─── Auth ─────────────────────────────────────────────────────────────────────

export interface AuthJudge {
  id: string;
  judgeId: string;
  fullName: string;
  department: string;
}

// ─── Event ────────────────────────────────────────────────────────────────────

export type AllowedFileType = 'JPEG' | 'PDF' | 'MP3' | 'MP4';
export type EventStatus = 'upcoming' | 'active' | 'grading' | 'completed';

export interface Event {
  _id: string;
  name: string;
  description: string;
  department: string;
  status: EventStatus;
  allowedFileTypes: AllowedFileType[];
  startDate: string;
  endDate: string;
}

// ─── Grading Attribute ────────────────────────────────────────────────────────

export interface GradingAttribute {
  _id: string;
  eventId: string;
  attributeName: string;
  maxScore: number;
  order: number;
}

// ─── Submission list item (judge view — returned by GET /submissions/event/:eventId)
export type SubmissionStatus = 'pending_review' | 'under_review' | 'graded';

export interface Submission {
  _id: string;
  userName: string;          // pre-flattened by the backend (userId.fullName)
  eventId: string;
  fileType: AllowedFileType;
  originalFileName?: string;
  fileSizeMB?: number;
  status: SubmissionStatus;
  submittedAt: string;
  isGradedByMe: boolean;     // convenience flag set by the backend
}

// ─── Single submission detail (judge view — returned by GET /submissions/:id)
export interface SubmissionDetail {
  _id: string;
  userName: string;
  fileType: AllowedFileType;
  driveWebViewLink: string;
  driveDownloadLink: string;
  originalFileName: string;
  fileSizeMB: number;
  submittedAt: string;
  eventId: string;
}

// ─── Grade ────────────────────────────────────────────────────────────────────

export interface GradeScore {
  attributeId: string;
  attributeName: string;
  score: number;
  maxScore: number;
}

export interface Grade {
  _id: string;
  submissionId: string;
  judgeId: string;
  eventId: string;
  scores: GradeScore[];
  totalScore: number;
  submittedAt: string;
}

// ─── API Envelope ─────────────────────────────────────────────────────────────

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}
