import { Router } from 'express';
import { requireUser, requireJudge, requireAdmin } from '../middleware/auth.middleware.js';
import { uploadMiddleware } from '../middleware/upload.middleware.js';
import {
  submitFile,
  getMySubmission,
  getEventSubmissions,
  getSubmissionDetail,
  getAdminEventSubmissions
} from '../controllers/submission.controller.js';

export const submissionRouter = Router();

// ─── POST /submissions — user submits (or re-submits) a file ─────────────────
submissionRouter.post('/', requireUser, uploadMiddleware.single('file'), submitFile);

// ─── GET /submissions/me/:eventId — user: get own submission for an event ──────
submissionRouter.get('/me/:eventId', requireUser, getMySubmission);

// ─── GET /submissions/event/:eventId — judge: list all submissions for an event ─
submissionRouter.get('/event/:eventId', requireJudge, getEventSubmissions);

// ─── GET /submissions/:id — judge: view a single submission (file links) ──────
submissionRouter.get('/:id', requireJudge, getSubmissionDetail);

// ─── GET /submissions/admin/event/:eventId — admin: full submission list ──────
submissionRouter.get('/admin/event/:eventId', requireAdmin, getAdminEventSubmissions);
