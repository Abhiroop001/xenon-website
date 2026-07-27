import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IGradingAttribute extends Document {
  eventId: Types.ObjectId;
  attributeName: string;    // e.g. "Vocals", "Creativity", "Stage Presence"
  maxScore: number;         // e.g. 10, 25, 50
  order: number;            // display order in judge's grading form (0-indexed)
  createdAt: Date;
  updatedAt: Date;
}

const GradingAttributeSchema = new Schema<IGradingAttribute>(
  {
    eventId:       { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    attributeName: { type: String, required: true, trim: true },
    maxScore:      { type: Number, required: true, min: 1 },
    order:         { type: Number, required: true, default: 0 },
  },
  { timestamps: true }
);

// Ordered retrieval for judge grading form
GradingAttributeSchema.index({ eventId: 1, order: 1 });

export const GradingAttributeModel = mongoose.model<IGradingAttribute>(
  'GradingAttribute',
  GradingAttributeSchema
);
