import type { CorsOptions } from 'cors';

// ─── CORS_ALLOW_ALL bypass — set to 'true' to open CORS to any origin ─────────
// Useful during development / internal testing when frontend IPs change.
// Remove or set to 'false' before going fully public.
const ALLOW_ALL = process.env['CORS_ALLOW_ALL'] === 'true';

const rawOrigins = [
  process.env['CORS_ORIGIN_USER'],
  process.env['CORS_ORIGIN_JUDGE'],
  process.env['CORS_ORIGIN_ADMIN'],
  // Allow Vercel production deployment URLs by default
  'https://xenon-user-frontend.vercel.app',
  'https://xenon-judge-frontend.vercel.app',
  'https://xenon-admin-frontend.vercel.app',
  // Allow localhost in development
  ...(process.env['NODE_ENV'] === 'development'
    ? [
        'http://localhost:5173',
        'http://localhost:5174',
        'http://localhost:5175',
        'http://localhost:3000',
        'http://localhost:3001',
        'http://localhost:3002',
        'http://localhost:3003',
      ]
    : []),
].filter(Boolean) as string[];

const ALLOWED_ORIGINS = Array.from(
  new Set(rawOrigins.map((o) => o.trim().replace(/\/+$/, '')))
);

export const corsOptions: CorsOptions = {
  origin: (origin, callback) => {
    // ── Open mode: allow every origin ───────────────────────────────────────
    if (ALLOW_ALL) {
      return callback(null, true);
    }

    // Allow requests with no origin (server-to-server, Postman, health checks)
    if (!origin) {
      return callback(null, true);
    }

    const normalizedOrigin = origin.trim().replace(/\/+$/, '');
    if (ALLOWED_ORIGINS.includes(normalizedOrigin)) {
      callback(null, true);
    } else {
      console.warn(`[CORS] Blocked request from origin: ${origin}`);
      callback(new Error(`Origin ${origin} is not allowed by CORS policy`), false);
    }
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  exposedHeaders: ['X-Total-Count'],
  credentials: true,
  maxAge: 86400, // 24 hours — preflight cache
};
