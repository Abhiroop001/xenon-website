import mongoose, { Document, Schema, Types } from 'mongoose';

export type AllowedFileType = 'JPEG' | 'PDF' | 'MP3' | 'MP4';
export type EventStatus = 'upcoming' | 'active' | 'grading' | 'completed';

interface ITutorialVideo {
  title: string;
  driveFileId: string;    // Google Drive file ID for streaming
  order: 1 | 2;
}

export interface IEvent extends Document {
  programId: Types.ObjectId;
  name: string;
  description: string;
  guidelines: string;             // rich text / markdown content
  department: string;             // used to auto-assign judges
  status: EventStatus;
  allowedFileTypes: AllowedFileType[];
  maxFileSizeMB: number;
  tutorialVideos: ITutorialVideo[];   // max 2
  startDate: Date;
  endDate: Date;
  gradingAttributes: Types.ObjectId[];
  maxTotalScore: number;          // sum of all GradingAttribute maxScores (denormalised)
  registrationCount: number;      // denormalised counter for analytics
  submissionCount: number;        // denormalised counter for analytics
  createdAt: Date;
  updatedAt: Date;
}

const TutorialVideoSchema = new Schema<ITutorialVideo>(
  {
    title:       { type: String, required: true },
    driveFileId: { type: String, required: true },
    order:       { type: Number, enum: [1, 2], required: true },
  },
  { _id: false }
);

const validateMaxTwoVideos = (v: unknown[]): boolean => v.length <= 2;

const EventSchema = new Schema<IEvent>(
  {
    programId: { type: Schema.Types.ObjectId, ref: 'Program', required: true },
    name:      { type: String, required: true, trim: true },
    description: { type: String, required: true },
    guidelines:  { type: String, required: true },
    department:  { type: String, required: true },
    status: {
      type: String,
      enum: ['upcoming', 'active', 'grading', 'completed'],
      default: 'upcoming',
    },
    allowedFileTypes: {
      type: [String],
      enum: ['JPEG', 'PDF', 'MP3', 'MP4'],
      required: true,
    },
    maxFileSizeMB: { type: Number, default: 100 },
    tutorialVideos: {
      type:     [TutorialVideoSchema],
      default:  [],
      validate: [validateMaxTwoVideos, 'Maximum 2 tutorial videos are allowed per event'],
    },
    startDate:          { type: Date, required: true },
    endDate:            { type: Date, required: true },
    gradingAttributes:  [{ type: Schema.Types.ObjectId, ref: 'GradingAttribute' }],
    maxTotalScore:      { type: Number, default: 0 },
    registrationCount:  { type: Number, default: 0 },
    submissionCount:    { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Redis cache keys: events:active  |  events:program:{programId}
EventSchema.index({ status: 1 });
EventSchema.index({ programId: 1, status: 1 });
EventSchema.index({ department: 1 });
EventSchema.index({ startDate: 1, endDate: 1 });

export const EventModel = mongoose.model<IEvent>('Event', EventSchema);
