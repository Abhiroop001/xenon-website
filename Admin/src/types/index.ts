// ─── Auth ─────────────────────────────────────────────────────────────────────

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

// ─── Program ──────────────────────────────────────────────────────────────────

export interface Program {
  _id: string;
  name: string;
  description: string;
  imageUrl: string;
  isActive: boolean;
  events: string[];
  createdAt: string;
}

// ─── Event ────────────────────────────────────────────────────────────────────

export type AllowedFileType = 'JPEG' | 'PDF' | 'MP3' | 'MP4';
export type EventStatus = 'upcoming' | 'active' | 'grading' | 'completed';

export interface Event {
  _id: string;
  programId: string | Program;
  name: string;
  description: string;
  department: string;
  status: EventStatus;
  allowedFileTypes: AllowedFileType[];
  maxFileSizeMB: number;
  startDate: string;
  endDate: string;
  maxTotalScore: number;
  registrationCount: number;
  submissionCount: number;
}

// ─── Judge ────────────────────────────────────────────────────────────────────

export interface Judge {
  _id: string;
  judgeId: string;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  isActive: boolean;
  assignedEvents: string[] | Event[];
  createdAt: string;
}

// ─── Grading Attribute ────────────────────────────────────────────────────────

export interface GradingAttribute {
  _id: string;
  eventId: string;
  attributeName: string;
  maxScore: number;
  order: number;
}

// ─── Leaderboard ──────────────────────────────────────────────────────────────

export interface LeaderboardEntry {
  _id: string; // The user ID from mongodb grouping
  rank?: number;
  fullName: string;
  email: string;
  avatarUrl?: string;
  averageScore: number;
  judgesCount: number;
}

// ─── Analytics ────────────────────────────────────────────────────────────────

export interface AnalyticsOverview {
  totals: {
    users: number;
    judges: number;
    programs: number;
    events: number;
    registrations: number;
    submissions: number;
    grades: number;
  };
  registrationsPerEvent: Array<{ eventId?: string; eventName: string; count: number }>;
  statusDistribution?: Array<{ status: string; count: number }>;
  activityVelocity?: Array<{ day: string; date: string; registrations: number; submissions: number }>;
}
