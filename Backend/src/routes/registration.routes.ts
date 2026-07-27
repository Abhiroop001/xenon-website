import { Router } from 'express';
import { requireUser } from '../middleware/auth.middleware.js';
import {
  registerForEvent,
  getMyRegistrations,
  getEventRegistrations,
  checkRegistrationStatus
} from '../controllers/registration.controller.js';

export const registrationRouter = Router();

// ─── POST /registrations — user registers for an event ───────────────────────
registrationRouter.post('/', requireUser, registerForEvent);

// ─── GET /registrations/me — list all registrations for the current user ──────
registrationRouter.get('/me', requireUser, getMyRegistrations);

// ─── GET /registrations/event/:eventId — admin: all registrations for an event ─
registrationRouter.get('/event/:eventId', getEventRegistrations);

// ─── GET /registrations/check/:eventId — user: check own registration status ──
registrationRouter.get('/check/:eventId', requireUser, checkRegistrationStatus);
