import type { Request, Response } from 'express';
import { RegistrationModel } from '../models/Registration.model.js';
import { EventModel } from '../models/Event.model.js';
import { UserModel } from '../models/User.model.js';
import { AppError } from '../middleware/error.middleware.js';
import { invalidateCache } from '../utils/cache.util.js';
import { CacheKeys } from '../config/redis.config.js';
import { sendRegistrationConfirmation } from '../services/mail.service.js';
import type { ApiResponse } from '../types/api.types.js';

export const registerForEvent = async (req: Request, res: Response) => {
  const userId = req.user!.sub as string;
  const { eventId, hasAcceptedTerms, formData } = req.body as {
    eventId: string;
    hasAcceptedTerms: boolean;
    formData: {
      fullName: string;
      email: string;
      age: number;
      phone: string;
      address: string;
    };
  };

  if (!hasAcceptedTerms) {
    throw new AppError('You must accept the event terms before registering.', 400);
  }

  const event = await EventModel.findById(eventId);
  if (!event) throw new AppError('Event not found.', 404);

  if (event.status === 'completed') {
    throw new AppError('Registration is closed — this event has ended.', 400);
  }

  const existing = await RegistrationModel.findOne({ userId, eventId });
  if (existing) throw new AppError('You are already registered for this event.', 409);

  const registration = await RegistrationModel.create({
    userId,
    eventId,
    programId: event.programId,
    formData,
    hasAcceptedTerms,
  });

  await EventModel.findByIdAndUpdate(eventId, { $inc: { registrationCount: 1 } });

  await UserModel.findByIdAndUpdate(userId, {
    $push: {
      eventHistory: {
        eventId,
        programId: event.programId,
        registeredAt: new Date(),
        standing: null,
        totalScore: null,
      },
    },
  });

  await invalidateCache(
    CacheKeys.USER_DASHBOARD(userId),
    CacheKeys.USER_PROFILE(userId),
    CacheKeys.EVENT_ANALYTICS(eventId),
    CacheKeys.ANALYTICS_OVERVIEW
  );

  sendRegistrationConfirmation({
    to:          formData.email,
    userName:    formData.fullName,
    eventName:   event.name,
    programName: event.programId.toString(),
    startDate:   event.startDate.toDateString(),
  }).catch((err) => console.error('[Mail] Failed to send registration email:', err));

  res.status(201).json({ success: true, data: registration } satisfies ApiResponse);
};

export const getMyRegistrations = async (req: Request, res: Response) => {
  const userId = req.user!.sub as string;

  const registrations = await RegistrationModel.find({ userId })
    .populate('eventId', 'name status startDate endDate allowedFileTypes')
    .populate('programId', 'name imageUrl')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, data: registrations } satisfies ApiResponse);
};

export const getEventRegistrations = async (req: Request, res: Response) => {
  const { eventId } = req.params;

  const registrations = await RegistrationModel.find({ eventId })
    .populate('userId', 'fullName email avatarUrl')
    .sort({ registeredAt: -1 })
    .lean();

  res.json({
    success: true,
    data: registrations,
    message: `${registrations.length} registration(s) found.`,
  } satisfies ApiResponse);
};

export const checkRegistrationStatus = async (req: Request, res: Response) => {
  const userId  = req.user!.sub;
  const { eventId } = req.params;

  const registration = await RegistrationModel.findOne({ userId, eventId }).lean();

  res.json({
    success: true,
    data: { isRegistered: !!registration, registration: registration ?? null },
  } satisfies ApiResponse);
};
