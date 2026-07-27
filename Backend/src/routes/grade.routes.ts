import { Router } from 'express';
import { requireJudge, requireAdmin } from '../middleware/auth.middleware.js';
import {
  getGradingAttributes,
  submitGrade,
  getMyGrade,
  getLeaderboard,
  getEventGrades
} from '../controllers/grade.controller.js';

export const gradeRouter = Router();

// ─── GET /grades/attributes/:eventId — judge reads grading attributes ─────────
gradeRouter.get('/attributes/:eventId', requireJudge, getGradingAttributes);

// ─── POST /grades — judge submits (or updates) a grade ───────────────────────
gradeRouter.post('/', requireJudge, submitGrade);

// ─── GET /grades/submission/:submissionId — judge: get own grade for a submission
gradeRouter.get('/submission/:submissionId', requireJudge, getMyGrade);

// ─── GET /grades/leaderboard/:eventId — admin: aggregate leaderboard ─────────
gradeRouter.get('/leaderboard/:eventId', requireAdmin, getLeaderboard);

// ─── GET /grades/event/:eventId — admin: all grades for an event ─────────────
gradeRouter.get('/event/:eventId', requireAdmin, getEventGrades);
