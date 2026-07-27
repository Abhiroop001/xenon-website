import { Router } from 'express';
import passport from 'passport';
import { requireJudge } from '../middleware/auth.middleware.js';
import {
  registerUser,
  loginUser,
  loginJudge,
  getJudgeMe,
  loginAdmin,
  googleAuthCallbackResponse
} from '../controllers/auth.controller.js';

export const authRouter = Router();

// ─── POST /auth/user/register ─────────────────────────────────────────────────
authRouter.post('/user/register', registerUser);

// ─── POST /auth/user/login ────────────────────────────────────────────────────
authRouter.post('/user/login', loginUser);

// ─── POST /auth/judge/login ───────────────────────────────────────────────────
authRouter.post('/judge/login', loginJudge);

// ─── GET /auth/judge/me ───────────────────────────────────────────────────────
authRouter.get('/judge/me', requireJudge, getJudgeMe);

// ─── POST /auth/admin/login ───────────────────────────────────────────────────
authRouter.post('/admin/login', loginAdmin);

// ─── GET /auth/google — redirect to Google OAuth ─────────────────────────────
authRouter.get('/google', (req, res, next) => {
  const origin = (req.query['redirect_origin'] as string) || req.headers.referer || '';
  const state = origin ? Buffer.from(origin).toString('base64') : '';
  passport.authenticate('google', { scope: ['profile', 'email'], session: false, state })(req, res, next);
});

authRouter.get(
  '/google/callback',
  (req, res, next) => {
    let frontendUrl = process.env['CORS_ORIGIN_USER'] || 'https://xenon-user-frontend.vercel.app';
    if (req.query['state']) {
      try {
        const decoded = Buffer.from(req.query['state'] as string, 'base64').toString('utf-8');
        if (decoded.startsWith('http')) {
          frontendUrl = new URL(decoded).origin;
        }
      } catch {}
    }
    passport.authenticate('google', { session: false, failureRedirect: `${frontendUrl}/login?error=oauth_failed` })(req, res, next);
  },
  googleAuthCallbackResponse
);
