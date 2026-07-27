import mongoose, { Document, Schema, Types } from 'mongoose';

// ─── Embedded Sub-Documents ───────────────────────────────────────────────────

interface IEventHistory {
  eventId: Types.ObjectId;
  programId: Types.ObjectId;
  registeredAt: Date;
  standing: number | null;       // rank after grading is complete
  totalScore: number | null;     // computed by backend after all grades are in
}

// ─── Main Interface ───────────────────────────────────────────────────────────

export interface IUser extends Document {
  // Identity
  fullName: string;
  email: string;
  passwordHash?: string;           // undefined when using Google OAuth
  googleId?: string;               // undefined for email/password users
  age: number;
  phone: string;
  address: string;
  avatarUrl?: string;

  // Auth
  authProvider: 'local' | 'google';
  isEmailVerified: boolean;

  // Event History (denormalised snapshot for dashboard performance)
  eventHistory: IEventHistory[];

  // Timestamps
  createdAt: Date;
  updatedAt: Date;
}

// ─── Sub-Schema ───────────────────────────────────────────────────────────────

const EventHistorySchema = new Schema<IEventHistory>(
  {
    eventId:      { type: Schema.Types.ObjectId, ref: 'Event',   required: true },
    programId:    { type: Schema.Types.ObjectId, ref: 'Program', required: true },
    registeredAt: { type: Date, default: Date.now },
    standing:     { type: Number, default: null },
    totalScore:   { type: Number, default: null },
  },
  { _id: false }
);

// ─── Main Schema ──────────────────────────────────────────────────────────────

const UserSchema = new Schema<IUser>(
  {
    fullName:        { type: String, required: true, trim: true },
    email:           { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash:    { type: String },
    googleId:        { type: String, sparse: true, unique: true },
    age:             { type: Number, min: 1, max: 120 },
    phone:           { type: String, trim: true },
    address:         { type: String, trim: true },
    avatarUrl:       { type: String },
    authProvider:    { type: String, enum: ['local', 'google'], required: true },
    isEmailVerified: { type: Boolean, default: false },
    eventHistory:    { type: [EventHistorySchema], default: [] },
  },
  { timestamps: true }
);

// Index for fast dashboard history lookup
UserSchema.index({ 'eventHistory.eventId': 1 });

export const UserModel = mongoose.model<IUser>('User', UserSchema);
