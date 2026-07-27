import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IJudge extends Document {
  judgeId: string;                     // human-readable ID, e.g. "JDG-2025-001" (created by Admin)
  fullName: string;
  email: string;
  phone: string;
  passwordHash: string;
  department: string;                  // maps to an event department label for auto-assignment
  assignedEvents: Types.ObjectId[];    // events this judge must grade
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const JudgeSchema = new Schema<IJudge>(
  {
    judgeId:        { type: String, required: true, unique: true },
    fullName:       { type: String, required: true, trim: true },
    email:          { type: String, required: true, unique: true, lowercase: true },
    phone:          { type: String, required: true },
    passwordHash:   { type: String, required: true },
    department:     { type: String, required: true },
    assignedEvents: [{ type: Schema.Types.ObjectId, ref: 'Event' }],
    isActive:       { type: Boolean, default: true },
  },
  { timestamps: true }
);

JudgeSchema.index({ department: 1 });

export const JudgeModel = mongoose.model<IJudge>('Judge', JudgeSchema);
