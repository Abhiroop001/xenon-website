import type { Request, Response, NextFunction } from 'express';
import type { ApiResponse } from '../types/api.types.js';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode  = statusCode;
    this.isOperational = true;
    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace(this);
  }
}

// ─── 404 Handler ──────────────────────────────────────────────────────────────

export function notFoundHandler(req: Request, res: Response, _next: NextFunction): void {
  res.status(404).json({
    success: false,
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  } satisfies ApiResponse);
}

// ─── Global Error Handler ─────────────────────────────────────────────────────

export function globalErrorHandler(
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  // CORS errors from the cors package
  if (err.message.includes('not allowed by CORS')) {
    res.status(403).json({ success: false, error: err.message } satisfies ApiResponse);
    return;
  }

  // Operational errors (thrown intentionally)
  if (err instanceof AppError && err.isOperational) {
    res.status(err.statusCode).json({ success: false, error: err.message } satisfies ApiResponse);
    return;
  }

  // Multer upload errors (LIMIT_FILE_SIZE, etc.)
  if (err.name === 'MulterError') {
    let message = err.message;
    if ((err as any).code === 'LIMIT_FILE_SIZE') {
      message = 'File size is too large. Maximum allowed file size is 200 MB.';
    }
    res.status(400).json({ success: false, error: message } satisfies ApiResponse);
    return;
  }

  // Connection aborted by client during upload
  if (err.message === 'Request aborted') {
    res.status(400).json({ success: false, error: 'Upload connection was closed or timed out.' } satisfies ApiResponse);
    return;
  }

  // Mongoose validation errors
  if (err.name === 'ValidationError') {
    res.status(400).json({ success: false, error: err.message } satisfies ApiResponse);
    return;
  }

  // Mongoose duplicate key
  if ((err as NodeJS.ErrnoException).code === '11000') {
    res.status(409).json({
      success: false,
      error: 'A record with that value already exists.',
    } satisfies ApiResponse);
    return;
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    res.status(401).json({ success: false, error: 'Invalid or expired token.' } satisfies ApiResponse);
    return;
  }

  // Unexpected errors
  console.error(`[Error] ${req.method} ${req.originalUrl}:`, err);
  res.status(500).json({
    success: false,
    error: process.env['NODE_ENV'] === 'production' ? 'Internal server error.' : err.message,
  } satisfies ApiResponse);
}
