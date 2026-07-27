import { Router } from 'express';
import { requireAdmin } from '../middleware/auth.middleware.js';
import {
  createJudge,
  assignEventsToJudge,
  listJudges,
  deactivateJudge,
  deleteJudge,
  createGradingAttribute,
  listGradingAttributes,
  updateGradingAttribute,
  deleteGradingAttribute,
  getAnalytics,
  getLeaderboard,
  getJudgeGrades,
  listUsers,
  createUser,
  updateUser,
  deleteUser,
  clearAdminCache,
} from '../controllers/admin.controller.js';

export const adminRouter = Router();

// All admin routes require Admin JWT
adminRouter.use(requireAdmin);

adminRouter.post('/clear-cache', clearAdminCache);

// ─── Judge Management ─────────────────────────────────────────────────────────
adminRouter.post('/judges', createJudge);
adminRouter.patch('/judges/:id/assign-events', assignEventsToJudge);
adminRouter.get('/judges', listJudges);
adminRouter.patch('/judges/:id/deactivate', deactivateJudge);
adminRouter.delete('/judges/:id', deleteJudge);

// ─── Grading Attribute Management ────────────────────────────────────────────
adminRouter.post('/grading-attributes', createGradingAttribute);
adminRouter.get('/grading-attributes/:eventId', listGradingAttributes);
adminRouter.put('/grading-attributes/:id', updateGradingAttribute);
adminRouter.delete('/grading-attributes/:id', deleteGradingAttribute);

// ─── Analytics Overview ───────────────────────────────────────────────────────
adminRouter.get('/analytics', getAnalytics);
adminRouter.get('/analytics/leaderboard/:eventId', getLeaderboard);
adminRouter.get('/analytics/grades/:eventId/:userId', getJudgeGrades);

// ─── User Management ──────────────────────────────────────────────────────────
adminRouter.get('/users', listUsers);
adminRouter.post('/users', createUser);
adminRouter.put('/users/:id', updateUser);
adminRouter.delete('/users/:id', deleteUser);
