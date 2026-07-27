import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IRegistration extends Document {
  userId: Types.ObjectId;
  eventId: Types.ObjectId;
  programId: Types.ObjectId;
  // Registration form data — captured as a snapshot at time of registration
  formData: {
    fullName: string;
    email: string;
    age: number;
    phone: string;
    address: string;
  };
  hasAcceptedTerms: boolean;   // must be true; enforced by API before saving
  registeredAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const RegistrationSchema = new Schema<IRegistration>(
  {
    userId:    { type: Schema.Types.ObjectId, ref: 'User',    required: true },
    eventId:   { type: Schema.Types.ObjectId, ref: 'Event',   required: true },
    programId: { type: Schema.Types.ObjectId, ref: 'Program', required: true },
    formData: {
      fullName: { type: String, required: true },
      email:    { type: String, required: true, lowercase: true },
      age:      { type: Number, required: true, min: 1 },
      phone:    { type: String, required: true },
      address:  { type: String, required: true },
    },
    hasAcceptedTerms: { type: Boolean, required: true, default: false },
    registeredAt:     { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Enforce one registration per user per event
RegistrationSchema.index({ userId: 1, eventId: 1 }, { unique: true });
RegistrationSchema.index({ eventId: 1 });

export const RegistrationModel = mongoose.model<IRegistration>('Registration', RegistrationSchema);
