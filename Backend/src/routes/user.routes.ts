import { Router } from 'express';
import { requireUser } from '../middleware/auth.middleware.js';
import { getUserDashboard, updateUserProfile } from '../controllers/user.controller.js';

export const userRouter = Router();

// ─── GET /users/me — current user profile + dashboard data ───────────────────
userRouter.get('/me', requireUser, getUserDashboard);

// ─── PATCH /users/me — update profile fields ──────────────────────────────────
userRouter.patch('/me', requireUser, updateUserProfile);
