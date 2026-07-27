import { Router } from 'express';
import { requireAdmin } from '../middleware/auth.middleware.js';
import { uploadMiddleware } from '../middleware/upload.middleware.js';
import {
  listActivePrograms,
  getProgramDetail,
  createProgram,
  updateProgram,
  deleteProgram
} from '../controllers/program.controller.js';

export const programRouter = Router();

// ─── GET /programs — list all active programs (cached) ───────────────────────
programRouter.get('/', listActivePrograms);

// ─── GET /programs/:id — single program detail ────────────────────────────────
programRouter.get('/:id', getProgramDetail);

// ─── POST /programs — admin creates a program ─────────────────────────────────
programRouter.post('/', requireAdmin, uploadMiddleware.single('image'), createProgram);

// ─── PUT /programs/:id — admin updates a program ──────────────────────────────
programRouter.put('/:id', requireAdmin, uploadMiddleware.single('image'), updateProgram);

// ─── DELETE /programs/:id — admin deletes a program ──────────────────────────
programRouter.delete('/:id', requireAdmin, deleteProgram);
