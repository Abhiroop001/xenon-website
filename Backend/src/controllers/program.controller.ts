import type { Request, Response } from 'express';
import { ProgramModel } from '../models/Program.model.js';
import { AppError } from '../middleware/error.middleware.js';
import { getOrSet, invalidateCache, invalidateByPattern } from '../utils/cache.util.js';
import { CacheKeys, CacheTTL } from '../config/redis.config.js';
import { uploadImageToDrive } from '../services/drive.service.js';
import type { ApiResponse } from '../types/api.types.js';

export const listActivePrograms = async (_req: Request, res: Response) => {
  const programs = await getOrSet(
    CacheKeys.ACTIVE_PROGRAMS,
    CacheTTL.ACTIVE_PROGRAMS,
    () => ProgramModel.find({ isActive: true }).sort({ createdAt: -1 }).lean()
  );

  res.json({ success: true, data: programs } satisfies ApiResponse);
};

export const getProgramDetail = async (req: Request, res: Response) => {
  const id = req.params.id as string;

  const program = await getOrSet(
    CacheKeys.PROGRAM_DETAIL(id),
    CacheTTL.PROGRAM_DETAIL,
    () => ProgramModel.findById(id).populate('events').lean()
  );

  if (!program) throw new AppError('Program not found.', 404);

  res.json({ success: true, data: program } satisfies ApiResponse);
};

export const createProgram = async (req: Request, res: Response) => {
  const { name, description } = req.body as { name: string; description: string };

  let imageUrl = '';
  if (req.file) {
    const { webViewLink } = await uploadImageToDrive(
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype
    );
    imageUrl = webViewLink;
  }

  const program = await ProgramModel.create({ name, description, imageUrl });

  await invalidateCache(CacheKeys.ACTIVE_PROGRAMS);

  res.status(201).json({ success: true, data: program } satisfies ApiResponse);
};

export const updateProgram = async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const { name, description, isActive } = req.body as {
    name?: string;
    description?: string;
    isActive?: boolean | string;
  };

  const updates: Record<string, any> = {};
  if (name !== undefined) updates.name = name;
  if (description !== undefined) updates.description = description;
  if (isActive !== undefined) updates.isActive = isActive === 'true' || isActive === true;

  if (req.file) {
    const { webViewLink } = await uploadImageToDrive(
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype
    );
    updates.imageUrl = webViewLink;
  }

  const program = await ProgramModel.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
  if (!program) throw new AppError('Program not found.', 404);

  await invalidateCache(CacheKeys.ACTIVE_PROGRAMS, CacheKeys.PROGRAM_DETAIL(id));
  await invalidateByPattern(`events:program:${id}`);

  res.json({ success: true, data: program } satisfies ApiResponse);
};

export const deleteProgram = async (req: Request, res: Response) => {
  const id = req.params.id as string;

  const program = await ProgramModel.findByIdAndDelete(id);
  if (!program) throw new AppError('Program not found.', 404);

  const mongoose = await import('mongoose');
  const EventModel = mongoose.model('Event');
  const events = await EventModel.find({ programId: id });
  
  if (events.length > 0) {
    const eventIds = events.map(e => e._id);
    await EventModel.deleteMany({ programId: id });
    
    await mongoose.model('Registration').deleteMany({ eventId: { $in: eventIds } });
    await mongoose.model('Submission').deleteMany({ eventId: { $in: eventIds } });
    await mongoose.model('Grade').deleteMany({ eventId: { $in: eventIds } });
    await mongoose.model('GradingAttribute').deleteMany({ eventId: { $in: eventIds } });
    
    await mongoose.model('User').updateMany(
      { 'eventHistory.eventId': { $in: eventIds } },
      { $pull: { eventHistory: { eventId: { $in: eventIds } } } }
    );

    const eventCacheKeys = eventIds.map(eid => CacheKeys.EVENT_DETAIL(eid.toString()));
    await invalidateCache(...eventCacheKeys);
  }

  await invalidateCache(CacheKeys.ACTIVE_PROGRAMS, CacheKeys.PROGRAM_DETAIL(id), CacheKeys.ACTIVE_EVENTS);
  await invalidateByPattern(`events:program:${id}`);
  await invalidateByPattern(`events:active`); 

  res.json({ success: true, message: 'Program and its associated events deleted.' } satisfies ApiResponse);
};
