import mongoose, { Document, Schema, Types } from 'mongoose';
import type { AllowedFileType } from './Event.model.js';

export type SubmissionStatus = 'pending_review' | 'under_review' | 'graded';

export interface ISubmission extends Document {
  userId: Types.ObjectId;
  eventId: Types.ObjectId;
  registrationId: Types.ObjectId;

  // Google Drive metadata (binary file is stored on Drive, NOT in MongoDB)
  driveFileId: string;              // Drive File ID — used for streaming and deletion
  driveWebViewLink: string;         // shareable Google Drive view link
  driveDownloadLink: string;        // direct download/stream link
  originalFileName: string;
  fileType: AllowedFileType;
  fileSizeMB: number;

  // Overwrite versioning — old Drive file IDs queued for purge
  previousDriveFileIds: string[];   // purged immediately after a successful overwrite

  status: SubmissionStatus;
  submittedAt: Date;

  // Populated by backend after all judges grade
  totalScore?: number;
  finalRank?: number;

  createdAt: Date;
  updatedAt: Date;
}

const SubmissionSchema = new Schema<ISubmission>(
  {
    userId:         { type: Schema.Types.ObjectId, ref: 'User',         required: true },
    eventId:        { type: Schema.Types.ObjectId, ref: 'Event',        required: true },
    registrationId: { type: Schema.Types.ObjectId, ref: 'Registration', required: true },

    driveFileId:       { type: String, required: true },
    driveWebViewLink:  { type: String, required: true },
    driveDownloadLink: { type: String, required: true },
    originalFileName:  { type: String, required: true },
    fileType:          { type: String, enum: ['JPEG', 'PDF', 'MP3', 'MP4'], required: true },
    fileSizeMB:        { type: Number, required: true },

    previousDriveFileIds: { type: [String], default: [] },

    status:      { type: String, enum: ['pending_review', 'under_review', 'graded'], default: 'pending_review' },
    submittedAt: { type: Date, default: Date.now },
    totalScore:  { type: Number },
    finalRank:   { type: Number },
  },
  { timestamps: true }
);

// One submission document per user per event — re-submissions are upserts
SubmissionSchema.index({ userId: 1, eventId: 1 }, { unique: true });
SubmissionSchema.index({ eventId: 1, status: 1 });

export const SubmissionModel = mongoose.model<ISubmission>('Submission', SubmissionSchema);
