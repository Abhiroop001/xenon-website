import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import { GradeModel } from '../models/Grade.model.js';
import { SubmissionModel } from '../models/Submission.model.js';
import { GradingAttributeModel } from '../models/GradingAttribute.model.js';
import { UserModel } from '../models/User.model.js';
import { AppError } from '../middleware/error.middleware.js';
import { invalidateCache } from '../utils/cache.util.js';
import { CacheKeys } from '../config/redis.config.js';
import type { ApiResponse } from '../types/api.types.js';

type Params = { submissionId?: string; eventId?: string };
type TypedReq = Request<Params>;

export const getGradingAttributes = async (req: TypedReq, res: Response) => {
  const { eventId } = req.params;

  const attributes = await GradingAttributeModel.find({ eventId })
    .sort({ order: 1 })
    .lean();

  res.json({ success: true, data: attributes } satisfies ApiResponse);
};

export const submitGrade = async (req: Request, res: Response) => {
  const judgeId = req.judge!.sub;
  const { submissionId, scores } = req.body as {
    submissionId: string;
    scores: Array<{ attributeId: string; score: number }>;
  };

  const submission = await SubmissionModel.findById(submissionId);
  if (!submission) throw new AppError('Submission not found.', 404);

  const attributes = await GradingAttributeModel.find({
    _id: { $in: scores.map((s) => s.attributeId) },
  });

  if (attributes.length !== scores.length) {
    throw new AppError('One or more grading attribute IDs are invalid.', 400);
  }

  const attributeMap = new Map(attributes.map((a) => [a._id.toString(), a]));

  const enrichedScores = scores.map((s) => {
    const attr = attributeMap.get(s.attributeId);
    if (!attr) throw new AppError(`Attribute ${s.attributeId} not found.`, 400);
    if (typeof s.score !== 'number' || !Number.isFinite(s.score)) {
      throw new AppError(`Score for "${attr.attributeName}" must be a number.`, 400);
    }
    if (s.score < 0 || s.score > attr.maxScore) {
      throw new AppError(
        `Score for "${attr.attributeName}" must be between 0 and ${attr.maxScore}.`,
        400
      );
    }
    return {
      attributeId:   attr._id,
      attributeName: attr.attributeName,
      score:         s.score,
      maxScore:      attr.maxScore,
    };
  });

  const totalScore = enrichedScores.reduce((sum, s) => sum + s.score, 0);

  const grade = await GradeModel.findOneAndUpdate(
    { submissionId, judgeId },
    {
      eventId:     submission.eventId,
      userId:      submission.userId,
      scores:      enrichedScores,
      totalScore,
      submittedAt: new Date(),
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  if (submission.status === 'pending_review') {
    await SubmissionModel.findByIdAndUpdate(submissionId, { status: 'under_review' });
  }

  await invalidateCache(
    CacheKeys.LEADERBOARD(submission.eventId.toString()),
    CacheKeys.EVENT_ANALYTICS(submission.eventId.toString()),
    CacheKeys.USER_DASHBOARD(submission.userId.toString()),
    CacheKeys.ANALYTICS_OVERVIEW
  );

  res.status(201).json({ success: true, data: grade } satisfies ApiResponse);
};

export const getMyGrade = async (req: TypedReq, res: Response) => {
  const judgeId = req.judge!.sub;
  const submissionId = req.params.submissionId as string;

  const grade = await GradeModel.findOne({ submissionId, judgeId }).lean();

  res.json({ success: true, data: grade ?? null } satisfies ApiResponse);
};

export const getLeaderboard = async (req: TypedReq, res: Response) => {
  const eventId = req.params.eventId as string;
  if (!eventId || !mongoose.Types.ObjectId.isValid(eventId)) {
    throw new AppError('Invalid event ID format.', 400);
  }

  const leaderboard = await GradeModel.aggregate([
    { $match: { eventId: new mongoose.Types.ObjectId(eventId) } },
    {
      $group: {
        _id:        '$userId',
        avgScore:   { $avg: '$totalScore' },
        gradeCount: { $sum: 1 },
      },
    },
    { $sort: { avgScore: -1 } },
    {
      $lookup: {
        from:         'users',
        localField:   '_id',
        foreignField: '_id',
        as:           'user',
      },
    },
    { $unwind: '$user' },
    {
      $project: {
        _id:        0,
        userId:     '$_id',
        fullName:   '$user.fullName',
        avgScore:   { $round: ['$avgScore', 2] },
        gradeCount: 1,
      },
    },
  ]);

  const ranked = leaderboard.map((entry, index) => ({ ...entry, rank: index + 1 }));

  for (const entry of ranked) {
    await SubmissionModel.findOneAndUpdate(
      { userId: entry.userId, eventId },
      { totalScore: entry.avgScore, finalRank: entry.rank, status: 'graded' }
    );
    await UserModel.findOneAndUpdate(
      { _id: entry.userId, 'eventHistory.eventId': eventId },
      {
        $set: {
          'eventHistory.$.standing':   entry.rank,
          'eventHistory.$.totalScore': entry.avgScore,
        },
      }
    );
  }

  res.json({ success: true, data: ranked } satisfies ApiResponse);
};

export const getEventGrades = async (req: TypedReq, res: Response) => {
  const eventId = req.params.eventId as string;

  const grades = await GradeModel.find({ eventId })
    .populate('judgeId', 'fullName judgeId department')
    .populate('userId', 'fullName email')
    .lean();

  res.json({ success: true, data: grades } satisfies ApiResponse);
};
