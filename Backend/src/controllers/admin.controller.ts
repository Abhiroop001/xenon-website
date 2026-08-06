import type { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { JudgeModel } from '../models/Judge.model.js';
import { EventModel } from '../models/Event.model.js';
import { GradingAttributeModel } from '../models/GradingAttribute.model.js';
import { UserModel } from '../models/User.model.js';
import { GradeModel } from '../models/Grade.model.js';
import { AppError } from '../middleware/error.middleware.js';
import { invalidateCache, invalidateByPattern } from '../utils/cache.util.js';
import { CacheKeys } from '../config/redis.config.js';
import { sendJudgeCredentials } from '../services/mail.service.js';
import type { ApiResponse } from '../types/api.types.js';

// ─── Judge Management ─────────────────────────────────────────────────────────

export const createJudge = async (req: Request, res: Response) => {
  const { fullName, email, phone, department, plainPassword } = req.body as {
    fullName: string;
    email: string;
    phone: string;
    department: string;
    plainPassword: string;
  };

  const existing = await JudgeModel.findOne({ email: email.toLowerCase() });
  if (existing) throw new AppError('A judge with that email already exists.', 409);

  const count = await JudgeModel.countDocuments();
  const judgeId = `JDG-${new Date().getFullYear()}-${String(count + 1).padStart(3, '0')}`;
  const passwordHash = await bcrypt.hash(plainPassword, 12);

  const judge = await JudgeModel.create({
    judgeId,
    fullName,
    email,
    phone,
    passwordHash,
    department,
    assignedEvents: [],
  });

  sendJudgeCredentials({
    to:             email,
    judgeName:      fullName,
    judgeId,
    password:       plainPassword,
    assignedEvents: [],
  }).catch((err) => console.error('[Mail] Failed to send judge credentials:', err));

  res.status(201).json({
    success: true,
    data: { ...judge.toObject(), passwordHash: undefined },
    message: `Judge ${judgeId} created. Assign events from the Judges panel.`,
  } satisfies ApiResponse);
};

export const assignEventsToJudge = async (req: Request, res: Response) => {
  const { eventIds } = req.body as { eventIds: string[] };

  if (!Array.isArray(eventIds)) {
    throw new AppError('eventIds must be an array.', 400);
  }

  if (eventIds.length > 0) {
    const found = await EventModel.find({ _id: { $in: eventIds } }).select('_id');
    if (found.length !== eventIds.length) {
      throw new AppError('One or more event IDs are invalid.', 400);
    }
  }

  const judge = await JudgeModel.findByIdAndUpdate(
    req.params['id'],
    { assignedEvents: eventIds },
    { new: true }
  )
    .select('-passwordHash')
    .populate('assignedEvents', 'name status department');

  if (!judge) throw new AppError('Judge not found.', 404);

  res.json({
    success: true,
    data: judge,
    message: `Assigned ${eventIds.length} event(s) to ${judge.fullName}.`,
  } satisfies ApiResponse);
};

export const listJudges = async (_req: Request, res: Response) => {
  const judges = await JudgeModel.find()
    .select('-passwordHash')
    .populate('assignedEvents', 'name status department')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, data: judges } satisfies ApiResponse);
};

export const deactivateJudge = async (req: Request, res: Response) => {
  const judge = await JudgeModel.findByIdAndUpdate(
    req.params['id'],
    { isActive: false },
    { new: true }
  ).select('-passwordHash');

  if (!judge) throw new AppError('Judge not found.', 404);

  res.json({ success: true, data: judge } satisfies ApiResponse);
};

export const deleteJudge = async (req: Request, res: Response) => {
  const judge = await JudgeModel.findByIdAndDelete(req.params['id']);
  if (!judge) throw new AppError('Judge not found.', 404);

  await GradeModel.deleteMany({ judgeId: judge._id });
  await EventModel.updateMany(
    { assignedEvents: judge._id },
    { $pull: { assignedEvents: judge._id } }
  );

  res.json({ success: true, message: 'Judge removed.' } satisfies ApiResponse);
};

// ─── Grading Attribute Management ────────────────────────────────────────────

export const createGradingAttribute = async (req: Request, res: Response) => {
  const { eventId, attributeName, maxScore, order } = req.body as {
    eventId: string;
    attributeName: string;
    maxScore: number;
    order: number;
  };

  const event = await EventModel.findById(eventId);
  if (!event) throw new AppError('Event not found.', 404);

  const attribute = await GradingAttributeModel.create({ eventId, attributeName, maxScore, order });

  event.gradingAttributes.push(attribute._id);
  event.maxTotalScore += maxScore;
  await event.save();

  await invalidateCache(
    CacheKeys.JUDGE_GRADING_ATTRS(eventId),
    CacheKeys.EVENT_DETAIL(eventId)
  );

  res.status(201).json({ success: true, data: attribute } satisfies ApiResponse);
};

export const listGradingAttributes = async (req: Request, res: Response) => {
  const attributes = await GradingAttributeModel.find({ eventId: req.params['eventId'] })
    .sort({ order: 1 })
    .lean();

  res.json({ success: true, data: attributes } satisfies ApiResponse);
};

export const updateGradingAttribute = async (req: Request, res: Response) => {
  const { attributeName, maxScore, order } = req.body as {
    attributeName?: string;
    maxScore?: number;
    order?: number;
  };

  const updates: Record<string, any> = {};
  if (attributeName !== undefined) updates.attributeName = attributeName;
  if (maxScore !== undefined) updates.maxScore = maxScore;
  if (order !== undefined) updates.order = order;

  const attribute = await GradingAttributeModel.findByIdAndUpdate(
    req.params['id'],
    updates,
    { new: true, runValidators: true }
  );
  if (!attribute) throw new AppError('Grading attribute not found.', 404);

  const allAttrs = await GradingAttributeModel.find({ eventId: attribute.eventId });
  const newTotal = allAttrs.reduce((sum, a) => sum + (a.maxScore || 0), 0);
  await EventModel.findByIdAndUpdate(attribute.eventId, { maxTotalScore: newTotal });

  await invalidateCache(
    CacheKeys.JUDGE_GRADING_ATTRS(attribute.eventId.toString()),
    CacheKeys.EVENT_DETAIL(attribute.eventId.toString())
  );

  res.json({ success: true, data: attribute } satisfies ApiResponse);
};

export const deleteGradingAttribute = async (req: Request, res: Response) => {
  const attribute = await GradingAttributeModel.findByIdAndDelete(req.params['id']);
  if (!attribute) throw new AppError('Grading attribute not found.', 404);

  await EventModel.findByIdAndUpdate(attribute.eventId, {
    $pull:  { gradingAttributes: attribute._id },
    $inc:   { maxTotalScore: -attribute.maxScore },
  });

  await invalidateCache(
    CacheKeys.JUDGE_GRADING_ATTRS(attribute.eventId.toString()),
    CacheKeys.EVENT_DETAIL(attribute.eventId.toString())
  );

  res.json({ success: true, message: 'Grading attribute removed.' } satisfies ApiResponse);
};

// ─── Analytics Overview ───────────────────────────────────────────────────────

export const getAnalytics = async (_req: Request, res: Response) => {
  const [RegistrationModel, SubmissionModel, UserModel, ProgramModel, GradeModel] = await Promise.all([
    import('../models/Registration.model.js').then((m) => m.RegistrationModel),
    import('../models/Submission.model.js').then((m) => m.SubmissionModel),
    import('../models/User.model.js').then((m) => m.UserModel),
    import('../models/Program.model.js').then((m) => m.ProgramModel),
    import('../models/Grade.model.js').then((m) => m.GradeModel),
  ]);

  const [
    totalUsers,
    totalJudges,
    totalPrograms,
    totalEvents,
    totalRegistrations,
    totalSubmissions,
    totalGrades,
  ] = await Promise.all([
    UserModel.countDocuments(),
    JudgeModel.countDocuments(),
    ProgramModel.countDocuments({ isActive: true }),
    EventModel.countDocuments(),
    RegistrationModel.countDocuments(),
    SubmissionModel.countDocuments(),
    GradeModel.countDocuments(),
  ]);

  const regPerEvent = await RegistrationModel.aggregate([
    { $group: { _id: '$eventId', count: { $sum: 1 } } },
    { $lookup: { from: 'events', localField: '_id', foreignField: '_id', as: 'event' } },
    { $unwind: '$event' },
    { $project: { _id: 0, eventId: '$_id', eventName: '$event.name', count: 1 } },
    { $sort: { count: -1 } },
  ]);

  const statusCounts = await EventModel.aggregate([
    { $group: { _id: '$status', count: { $sum: 1 } } }
  ]);

  // Compute 7-day activity velocity (Registrations & Submissions)
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const [regActivity, subActivity] = await Promise.all([
    RegistrationModel.aggregate([
      { $match: { createdAt: { $gte: sevenDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 }
        }
      }
    ]),
    SubmissionModel.aggregate([
      { $match: { submittedAt: { $gte: sevenDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$submittedAt' } },
          count: { $sum: 1 }
        }
      }
    ])
  ]);

  const regMap = new Map(regActivity.map((r: any) => [r._id, r.count]));
  const subMap = new Map(subActivity.map((s: any) => [s._id, s.count]));

  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const activityVelocity = [];

  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0]!;
    const dayName = days[d.getDay()]!;
    activityVelocity.push({
      day: dayName,
      date: dateStr,
      registrations: regMap.get(dateStr) || 0,
      submissions: subMap.get(dateStr) || 0
    });
  }

  res.json({
    success: true,
    data: {
      totals: {
        users:         totalUsers,
        judges:        totalJudges,
        programs:      totalPrograms,
        events:        totalEvents,
        registrations: totalRegistrations,
        submissions:   totalSubmissions,
        grades:        totalGrades,
      },
      registrationsPerEvent: regPerEvent,
      statusDistribution: statusCounts.map((s: any) => ({ status: s._id, count: s.count })),
      activityVelocity,
    },
  } satisfies ApiResponse);
};

export const getLeaderboard = async (req: Request, res: Response) => {
  const eventId = req.params['eventId'] as string | undefined;
  if (!eventId || !mongoose.Types.ObjectId.isValid(eventId)) {
    throw new AppError('Invalid event ID format.', 400);
  }

  const leaderboard = await GradeModel.aggregate([
    { $match: { eventId: new mongoose.Types.ObjectId(eventId) } },
    { $group: {
        _id: '$userId',
        averageScore: { $avg: '$totalScore' },
        judgesCount: { $sum: 1 }
    }},
    { $lookup: {
        from: 'users',
        localField: '_id',
        foreignField: '_id',
        as: 'user'
    }},
    { $unwind: '$user' },
    { $project: {
        _id: 1,
        averageScore: { $round: ['$averageScore', 2] },
        judgesCount: 1,
        fullName: '$user.fullName',
        email: '$user.email',
        avatarUrl: '$user.avatarUrl'
    }},
    { $sort: { averageScore: -1 } }
  ]);

  leaderboard.forEach((entry, index) => {
    entry.rank = index + 1;
  });

  res.json({ success: true, data: leaderboard } satisfies ApiResponse);
};

export const getJudgeGrades = async (req: Request, res: Response) => {
  const { eventId, userId } = req.params;
  const grades = await GradeModel.find({ eventId, userId })
    .populate('judgeId', 'fullName department email')
    .sort({ submittedAt: -1 })
    .lean();
    
  res.json({ success: true, data: grades } satisfies ApiResponse);
};

// ─── User Management ──────────────────────────────────────────────────────────

export const listUsers = async (_req: Request, res: Response) => {
  const users = await UserModel.find()
    .select('-passwordHash')
    .sort({ createdAt: -1 })
    .lean();
  res.json({ success: true, data: users } satisfies ApiResponse);
};

export const createUser = async (req: Request, res: Response) => {
  const { fullName, email, phone, age, address, plainPassword } = req.body;
  const existing = await UserModel.findOne({ email: email.toLowerCase() });
  if (existing) throw new AppError('A user with that email already exists.', 409);

  let passwordHash;
  if (plainPassword) {
    passwordHash = await bcrypt.hash(plainPassword, 12);
  }

  const user = await UserModel.create({
    fullName,
    email: email.toLowerCase(),
    phone,
    age,
    address,
    passwordHash,
    authProvider: 'local',
    isEmailVerified: true
  });

  const userObj = user.toObject();
  delete userObj.passwordHash;

  res.status(201).json({ success: true, data: userObj } satisfies ApiResponse);
};

export const updateUser = async (req: Request, res: Response) => {
  const userId = req.params['id'] as string;
  const { fullName, email, phone, age, address, plainPassword } = req.body;

  const existingUser = await UserModel.findById(userId);
  if (!existingUser) throw new AppError('User not found.', 404);

  if (email && email.toLowerCase() !== existingUser.email.toLowerCase()) {
    const conflict = await UserModel.findOne({ email: email.toLowerCase() });
    if (conflict) throw new AppError('An account with that email already exists.', 409);
  }

  const updates: Record<string, any> = {};
  if (fullName !== undefined) updates.fullName = fullName;
  if (email !== undefined) updates.email = email.toLowerCase();
  if (phone !== undefined) updates.phone = phone;
  if (age !== undefined) updates.age = age;
  if (address !== undefined) updates.address = address;

  if (plainPassword) {
    updates.passwordHash = await bcrypt.hash(plainPassword, 12);
  }

  const user = await UserModel.findByIdAndUpdate(
    userId,
    updates,
    { new: true, runValidators: true }
  ).select('-passwordHash');

  await invalidateCache(CacheKeys.USER_PROFILE(userId), CacheKeys.USER_DASHBOARD(userId));

  res.json({ success: true, data: user } satisfies ApiResponse);
};

export const deleteUser = async (req: Request, res: Response) => {
  const userId = req.params['id'] as string;
  const user = await UserModel.findByIdAndDelete(userId);
  if (!user) throw new AppError('User not found.', 404);

  const { RegistrationModel } = await import('../models/Registration.model.js');
  const { SubmissionModel } = await import('../models/Submission.model.js');

  const registrations = await RegistrationModel.find({ userId }).select('eventId');
  const eventIdsToDecrement = registrations.map((r) => r.eventId);

  await RegistrationModel.deleteMany({ userId });
  await SubmissionModel.deleteMany({ userId });
  await GradeModel.deleteMany({ userId });

  if (eventIdsToDecrement.length > 0) {
    await EventModel.updateMany(
      { _id: { $in: eventIdsToDecrement } },
      { $inc: { registrationCount: -1 } }
    );
  }

  await invalidateCache(
    CacheKeys.USER_PROFILE(userId),
    CacheKeys.USER_DASHBOARD(userId),
    CacheKeys.ANALYTICS_OVERVIEW
  );

  res.json({ success: true, message: 'User deleted and all associated data cleaned up.' } satisfies ApiResponse);
};

export const clearAdminCache = async (_req: Request, res: Response) => {
  const { clearAllCache } = await import('../utils/cache.util.js');
  await clearAllCache();
  res.json({
    success: true,
    message: 'Redis cache successfully flushed & cleared across all endpoints.',
  } satisfies ApiResponse);
};
