import { Router } from 'express';
import { requireAdmin } from '../middleware/auth.middleware.js';
import {
  listActiveEvents,
  listEventsByProgram,
  getEventDetail,
  createEvent,
  updateEvent,
  updateEventStatus,
  deleteEvent
} from '../controllers/event.controller.js';

export const eventRouter = Router();

// ─── GET /events — all active events (cached) ────────────────────────────────
eventRouter.get('/', listActiveEvents);

// ─── GET /events/program/:programId — events under a program (cached) ─────────
eventRouter.get('/program/:programId', listEventsByProgram);

// ─── GET /events/:id — single event with grading attributes (cached) ─────────
eventRouter.get('/:id', getEventDetail);

// ─── POST /events — admin creates an event ────────────────────────────────────
eventRouter.post('/', requireAdmin, createEvent);

// ─── PUT /events/:id — admin updates an event ────────────────────────────────
eventRouter.put('/:id', requireAdmin, updateEvent);

// ─── PATCH /events/:id/status — admin updates event status ───────────────────
eventRouter.patch('/:id/status', requireAdmin, updateEventStatus);

// ─── DELETE /events/:id — admin deletes an event ─────────────────────────────
eventRouter.delete('/:id', requireAdmin, deleteEvent);
