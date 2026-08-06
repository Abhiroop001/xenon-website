import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import type { JWTPayload, UserJWTPayload, JudgeJWTPayload, AdminJWTPayload } from '../types/api.types.js';

// ─── Augment Express Request ──────────────────────────────────────────────────

declare global {
  namespace Express {
    interface User {
      sub?: string;
      role?: string;
      iat?: number;
      exp?: number;
      _id?: any; // For Mongoose
    }
    interface Request {
      user?: User;
      judge?: JudgeJWTPayload;
      admin?: AdminJWTPayload;
    }
  }
}

// ─── Token Extractor ──────────────────────────────────────────────────────────

function extractBearerToken(req: Request): string | null {
  const header = req.headers['authorization'];
  if (!header?.startsWith('Bearer ')) return null;
  return header.slice(7);
}

// ─── Generic Verifier ─────────────────────────────────────────────────────────

function verifyToken(token: string): JWTPayload | null {
  try {
    return jwt.verify(token, process.env['JWT_SECRET']!) as JWTPayload;
  } catch {
    return null;
  }
}

// ─── Role-Specific Middleware ─────────────────────────────────────────────────

/**
 * Protects routes accessible only by authenticated Users.
 */
export function requireUser(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ success: false, error: 'Authentication token required.' });
    return;
  }

  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ success: false, error: 'Invalid or expired authentication token.' });
    return;
  }
  if (payload.role !== 'user') {
    res.status(403).json({ success: false, error: 'Access denied. User role required.' });
    return;
  }

  req.user = payload as UserJWTPayload;
  next();
}

/**
 * Protects routes accessible only by authenticated Judges.
 */
export function requireJudge(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ success: false, error: 'Authentication token required.' });
    return;
  }

  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ success: false, error: 'Invalid or expired authentication token.' });
    return;
  }
  if (payload.role !== 'judge') {
    res.status(403).json({ success: false, error: 'Access denied. Judge role required.' });
    return;
  }

  req.judge = payload as JudgeJWTPayload;
  next();
}

/**
 * Protects routes accessible only by the Admin.
 */
export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ success: false, error: 'Authentication token required.' });
    return;
  }

  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ success: false, error: 'Invalid or expired authentication token.' });
    return;
  }
  if (payload.role !== 'admin') {
    res.status(403).json({ success: false, error: 'Access denied. Admin role required.' });
    return;
  }

  req.admin = payload as AdminJWTPayload;
  next();
}

/**
 * Optional auth — attaches user if token present and valid, but does not block.
 * Useful for public routes that show extra info when logged in.
 */
export function optionalUser(req: Request, _res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (token) {
    const payload = verifyToken(token);
    if (payload?.role === 'user') req.user = payload as UserJWTPayload;
  }
  next();
}
