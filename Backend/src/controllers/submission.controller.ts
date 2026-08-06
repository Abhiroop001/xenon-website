import type { Request, Response } from 'express';
import { SubmissionModel } from '../models/Submission.model.js';
import { RegistrationModel } from '../models/Registration.model.js';
import { EventModel } from '../models/Event.model.js';
import { UserModel } from '../models/User.model.js';
import { AppError } from '../middleware/error.middleware.js';
import { uploadFileToDrive, purgeOldDriveFiles } from '../services/drive.service.js';
import { invalidateCache, invalidateByPattern } from '../utils/cache.util.js';
import { CacheKeys } from '../config/redis.config.js';
import type { ApiResponse } from '../types/api.types.js';
import type { AllowedFileType } from '../models/Event.model.js';

const MIME_TO_FILETYPE: Record<string, AllowedFileType> = {
  'image/jpeg':        'JPEG',
  'image/jpg':         'JPEG',
  'image/pjpeg':       'JPEG',
  'image/png':         'JPEG',
  'application/pdf':   'PDF',
  'application/x-pdf': 'PDF',
  'audio/mpeg':        'MP3',
  'audio/mp3':         'MP3',
  'audio/x-mp3':       'MP3',
  'video/mp4':         'MP4',
};

export const submitFile = async (req: Request, res: Response) => {
  const userId = req.user!.sub as string;
  const { eventId } = req.body as { eventId: string };

  if (!req.file) throw new AppError('No file was uploaded.', 400);

  const registration = await RegistrationModel.findOne({ userId, eventId });
  if (!registration) throw new AppError('You are not registered for this event.', 403);

  const event = await EventModel.findById(eventId);
  if (!event) throw new AppError('Event not found.', 404);

  if (event.status === 'upcoming') {
    throw new AppError(
      `Submissions are not open yet. The event starts on ${event.startDate.toDateString()}.`,
      400
    );
  }
  if (event.status === 'grading' || event.status === 'completed') {
    throw new AppError('Submission window is closed for this event.', 400);
  }

  let fileType = MIME_TO_FILETYPE[req.file.mimetype.toLowerCase()];
  if (!fileType) {
    const ext = req.file.originalname.split('.').pop()?.toLowerCase();
    if (ext === 'jpg' || ext === 'jpeg' || ext === 'png') fileType = 'JPEG';
    else if (ext === 'pdf') fileType = 'PDF';
    else if (ext === 'mp3') fileType = 'MP3';
    else if (ext === 'mp4') fileType = 'MP4';
  }

  if (!fileType || !event.allowedFileTypes.includes(fileType)) {
    throw new AppError(
      `This event only accepts: ${event.allowedFileTypes.join(', ')}.`,
      400
    );
  }

  const fileSizeMB = req.file.size / (1024 * 1024);
  if (fileSizeMB > event.maxFileSizeMB) {
    throw new AppError(
      `File size (${fileSizeMB.toFixed(1)} MB) exceeds the ${event.maxFileSizeMB} MB limit.`,
      400
    );
  }

  const existing = await SubmissionModel.findOne({ userId, eventId });
  const filesToPurge: string[] = [];
  if (existing) {
    filesToPurge.push(existing.driveFileId, ...existing.previousDriveFileIds);
  }

  const userName =
    registration.formData?.fullName ||
    (await UserModel.findById(userId).select('fullName').lean())?.fullName ||
    userId;

  let driveResult;
  try {
    driveResult = await uploadFileToDrive(
      req.file.buffer,
      req.file.originalname,
      fileType,
      event.name,
      userName
    );
  } catch (driveErr: any) {
    console.error('[Google Drive Upload Failed]', driveErr);
    throw new AppError(`Google Drive Upload Error: ${driveErr.message || 'Storage service unavailable.'}`, 500);
  }

  const submission = await SubmissionModel.findOneAndUpdate(
    { userId, eventId },
    {
      registrationId:     registration._id,
      driveFileId:        driveResult.driveFileId,
      driveWebViewLink:   driveResult.driveWebViewLink,
      driveDownloadLink:  driveResult.driveDownloadLink,
      originalFileName:   driveResult.originalFileName,
      fileType,
      fileSizeMB:         driveResult.fileSizeMB,
      previousDriveFileIds: [],
      status:             'pending_review',
      submittedAt:        new Date(),
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  if (!existing) {
    await EventModel.findByIdAndUpdate(eventId, { $inc: { submissionCount: 1 } });
  }

  invalidateByPattern(`judge:*:submissions:${eventId}`).catch(console.error);
  invalidateCache(
    CacheKeys.EVENT_ANALYTICS(eventId),
    CacheKeys.ANALYTICS_OVERVIEW
  ).catch(console.error);

  if (filesToPurge.length > 0) {
    purgeOldDriveFiles(filesToPurge).catch(console.error);
  }

  res.status(201).json({
    success: true,
    data: {
      submissionId:      submission._id,
      driveWebViewLink:  driveResult.driveWebViewLink,
      driveDownloadLink: driveResult.driveDownloadLink,
      fileType,
      fileSizeMB:        driveResult.fileSizeMB,
      submittedAt:       submission.submittedAt,
      isOverwrite:       !!existing,
    },
    message: existing
      ? 'Your previous submission has been replaced.'
      : 'Submission uploaded successfully.',
  } satisfies ApiResponse);
};

export const getMySubmission = async (req: Request, res: Response) => {
  const userId  = req.user!.sub;
  const { eventId } = req.params;

  const submission = await SubmissionModel.findOne({ userId, eventId }).lean();

  res.json({ success: true, data: submission ?? null } satisfies ApiResponse);
};

export const getEventSubmissions = async (req: Request, res: Response) => {
  const { eventId } = req.params;
  const judgeId = req.judge!.sub;

  const submissions = await SubmissionModel.find({ eventId })
    .populate('userId', 'fullName')
    .sort({ submittedAt: -1 })
    .lean();

  const { GradeModel } = await import('../models/Grade.model.js');
  const gradedIds = new Set(
    (await GradeModel.find({ eventId, judgeId }).select('submissionId').lean())
      .map((g) => g.submissionId.toString())
  );

  const enriched = submissions.map((s) => ({
    _id:            s._id,
    userName:       (s.userId as { fullName?: string } | null)?.fullName ?? 'Unknown User',
    fileType:       s.fileType,
    submittedAt:    s.submittedAt,
    status:         s.status,
    isGradedByMe:   gradedIds.has(s._id.toString()),
  }));

  res.json({ success: true, data: enriched } satisfies ApiResponse);
};

export const getSubmissionDetail = async (req: Request, res: Response) => {
  const { id } = req.params;

  const submission = await SubmissionModel.findById(id)
    .populate('userId', 'fullName')
    .lean();

  if (!submission) throw new AppError('Submission not found.', 404);

  const safeView = {
    _id:              submission._id,
    userName:         (submission.userId as { fullName?: string } | null)?.fullName ?? 'Unknown User',
    fileType:         submission.fileType,
    driveWebViewLink: submission.driveWebViewLink,
    driveDownloadLink: submission.driveDownloadLink,
    originalFileName: submission.originalFileName,
    fileSizeMB:       submission.fileSizeMB,
    submittedAt:      submission.submittedAt,
    eventId:          submission.eventId,
  };

  res.json({ success: true, data: safeView } satisfies ApiResponse);
};

export const getAdminEventSubmissions = async (req: Request, res: Response) => {
  const { eventId } = req.params;

  const submissions = await SubmissionModel.find({ eventId })
    .populate('userId', 'fullName email phone')
    .populate('registrationId')
    .sort({ submittedAt: -1 })
    .lean();

  res.json({ success: true, data: submissions } satisfies ApiResponse);
};
