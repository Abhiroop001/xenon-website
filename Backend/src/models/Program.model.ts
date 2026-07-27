import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IProgram extends Document {
  name: string;
  description: string;
  imageUrl: string;           // Google Drive shareable link or CDN URL
  isActive: boolean;
  events: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const ProgramSchema = new Schema<IProgram>(
  {
    name:        { type: String, required: true, trim: true, unique: true },
    description: { type: String, required: true },
    imageUrl:    { type: String, required: true },
    isActive:    { type: Boolean, default: true },
    events:      [{ type: Schema.Types.ObjectId, ref: 'Event' }],
  },
  { timestamps: true }
);

// Redis cache key: programs:active
ProgramSchema.index({ isActive: 1 });

export const ProgramModel = mongoose.model<IProgram>('Program', ProgramSchema);
