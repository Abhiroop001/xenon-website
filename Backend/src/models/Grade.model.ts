import mongoose, { Document, Schema, Types } from 'mongoose';

interface IAttributeScore {
  attributeId: Types.ObjectId;
  attributeName: string;   // denormalised for fast reads without a join
  score: number;
  maxScore: number;        // denormalised for report generation
}

export interface IGrade extends Document {
  submissionId: Types.ObjectId;
  eventId: Types.ObjectId;
  judgeId: Types.ObjectId;
  userId: Types.ObjectId;   // denormalised for efficient leaderboard aggregation

  scores: IAttributeScore[];
  totalScore: number;        // sum of all attribute scores (computed before save)

  submittedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const AttributeScoreSchema = new Schema<IAttributeScore>(
  {
    attributeId:   { type: Schema.Types.ObjectId, ref: 'GradingAttribute', required: true },
    attributeName: { type: String, required: true },
    score:         { type: Number, required: true, min: 0 },
    maxScore:      { type: Number, required: true },
  },
  { _id: false }
);

const GradeSchema = new Schema<IGrade>(
  {
    submissionId: { type: Schema.Types.ObjectId, ref: 'Submission', required: true },
    eventId:      { type: Schema.Types.ObjectId, ref: 'Event',      required: true },
    judgeId:      { type: Schema.Types.ObjectId, ref: 'Judge',      required: true },
    userId:       { type: Schema.Types.ObjectId, ref: 'User',       required: true },
    scores:       { type: [AttributeScoreSchema], required: true },
    totalScore:   { type: Number, required: true },
    submittedAt:  { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// One grade document per judge per submission (revisions are upserts)
GradeSchema.index({ submissionId: 1, judgeId: 1 }, { unique: true });
// Descending totalScore for live leaderboard aggregation
GradeSchema.index({ eventId: 1, totalScore: -1 });
GradeSchema.index({ eventId: 1, userId: 1 });

export const GradeModel = mongoose.model<IGrade>('Grade', GradeSchema);
