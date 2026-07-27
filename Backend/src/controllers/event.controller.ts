import type { Request, Response } from 'express';
import { EventModel } from '../models/Event.model.js';
import { ProgramModel } from '../models/Program.model.js';
import { GradingAttributeModel } from '../models/GradingAttribute.model.js';
import { AppError } from '../middleware/error.middleware.js';
import { getOrSet, invalidateCache, invalidateByPattern } from '../utils/cache.util.js';
import { CacheKeys, CacheTTL } from '../config/redis.config.js';
import type { ApiResponse } from '../types/api.types.js';
import type { EventStatus, AllowedFileType } from '../models/Event.model.js';

type Params = { id?: string; programId?: string; eventId?: string };
type TypedReq = Request<Params>;

export const listActiveEvents = async (_req: Request, res: Response) => {
  const events = await getOrSet(
    CacheKeys.ACTIVE_EVENTS,
    CacheTTL.ACTIVE_EVENTS,
    () => EventModel.find({ status: { $in: ['upcoming', 'active'] } })
      .populate('programId', 'name imageUrl')
      .sort({ startDate: 1 })
      .lean()
  );

  res.json({ success: true, data: events } satisfies ApiResponse);
};

export const listEventsByProgram = async (req: TypedReq, res: Response) => {
  const programId = req.params.programId as string;

  const events = await getOrSet(
    CacheKeys.EVENTS_BY_PROGRAM(programId),
    CacheTTL.EVENTS_BY_PROGRAM,
    () => EventModel.find({ programId }).sort({ startDate: 1 }).lean()
  );

  res.json({ success: true, data: events } satisfies ApiResponse);
};

export const getEventDetail = async (req: TypedReq, res: Response) => {
  const id = req.params.id as string;

  const event = await getOrSet(
    CacheKeys.EVENT_DETAIL(id),
    CacheTTL.EVENT_DETAIL,
    () => EventModel.findById(id)
      .populate('gradingAttributes')
      .lean()
  );

  if (!event) throw new AppError('Event not found.', 404);

  res.json({ success: true, data: event } satisfies ApiResponse);
};

export const createEvent = async (req: Request, res: Response) => {
  const body = req.body as {
    programId: string;
    name: string;
    description: string;
    guidelines: string;
    department: string;
    allowedFileTypes: AllowedFileType[];
    maxFileSizeMB: number;
    startDate: string;
    endDate: string;
  };

  const program = await ProgramModel.findById(body.programId);
  if (!program) throw new AppError('Program not found.', 404);

  const event = await EventModel.create(body);

  program.events.push(event._id as import('mongoose').Types.ObjectId);
  await program.save();

  await invalidateCache(
    CacheKeys.ACTIVE_EVENTS,
    CacheKeys.EVENTS_BY_PROGRAM(body.programId),
    CacheKeys.PROGRAM_DETAIL(body.programId)
  );

  res.status(201).json({ success: true, data: event } satisfies ApiResponse);
};

export const updateEvent = async (req: TypedReq, res: Response) => {
  const id = req.params.id as string;

  const existing = await EventModel.findById(id);
  if (!existing) throw new AppError('Event not found.', 404);

  const event = await EventModel.findByIdAndUpdate(id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!event) throw new AppError('Event not found.', 404);

  if (req.body.programId && req.body.programId.toString() !== existing.programId.toString()) {
    await ProgramModel.findByIdAndUpdate(existing.programId, { $pull: { events: event._id } });
    await ProgramModel.findByIdAndUpdate(req.body.programId, { $addToSet: { events: event._id } });
    await invalidateCache(
      CacheKeys.EVENTS_BY_PROGRAM(existing.programId.toString()),
      CacheKeys.PROGRAM_DETAIL(existing.programId.toString())
    );
  }

  await invalidateCache(
    CacheKeys.ACTIVE_EVENTS,
    CacheKeys.EVENT_DETAIL(id),
    CacheKeys.EVENTS_BY_PROGRAM(event.programId.toString()),
    CacheKeys.PROGRAM_DETAIL(event.programId.toString())
  );

  res.json({ success: true, data: event } satisfies ApiResponse);
};

export const updateEventStatus = async (req: TypedReq, res: Response) => {
  const id = req.params.id as string;
  const { status } = req.body as { status: EventStatus };

  const validStatuses: EventStatus[] = ['upcoming', 'active', 'grading', 'completed'];
  if (!validStatuses.includes(status)) {
    throw new AppError(`Invalid status. Must be one of: ${validStatuses.join(', ')}`, 400);
  }

  const event = await EventModel.findByIdAndUpdate(id, { status }, { new: true });
  if (!event) throw new AppError('Event not found.', 404);

  await invalidateCache(
    CacheKeys.ACTIVE_EVENTS,
    CacheKeys.EVENT_DETAIL(id),
    CacheKeys.EVENTS_BY_PROGRAM(event.programId.toString()),
    CacheKeys.ANALYTICS_OVERVIEW
  );

  res.json({ success: true, data: event } satisfies ApiResponse);
};

export const deleteEvent = async (req: TypedReq, res: Response) => {
  const id = req.params.id as string;

  const event = await EventModel.findByIdAndDelete(id);
  if (!event) throw new AppError('Event not found.', 404);

  const mongoose = await import('mongoose');
  const eventObjId = new mongoose.Types.ObjectId(id);

  await ProgramModel.findByIdAndUpdate(event.programId, { $pull: { events: event._id } });

  await GradingAttributeModel.deleteMany({ eventId: id });
  await mongoose.model('Registration').deleteMany({ eventId: id });
  await mongoose.model('Submission').deleteMany({ eventId: id });
  await mongoose.model('Grade').deleteMany({ eventId: id });
  
  await mongoose.model('User').updateMany(
    { 'eventHistory.eventId': { $in: [id, eventObjId] } },
    { $pull: { eventHistory: { eventId: { $in: [id, eventObjId] } } } }
  );

  await mongoose.model('Judge').updateMany(
    { assignedEvents: { $in: [id, eventObjId] } },
    { $pull: { assignedEvents: { $in: [id, eventObjId] } } }
  );

  const { clearAllCache } = await import('../utils/cache.util.js');
  await clearAllCache();

  res.json({ success: true, message: 'Event deleted and Redis cache cleared.' } satisfies ApiResponse);
};
