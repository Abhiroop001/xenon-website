// Express app configuration
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';

import { corsOptions }   from './config/cors.config.js';
// Database and Redis are initialized in server.ts
import passport from './config/passport.config.js';

import { authRouter }         from './routes/auth.routes.js';
import { userRouter }         from './routes/user.routes.js';
import { programRouter }      from './routes/program.routes.js';
import { eventRouter }        from './routes/event.routes.js';
import { registrationRouter } from './routes/registration.routes.js';
import { submissionRouter }   from './routes/submission.routes.js';
import { gradeRouter }        from './routes/grade.routes.js';
import { adminRouter }        from './routes/admin.routes.js';

import {
  notFoundHandler,
  globalErrorHandler,
} from './middleware/error.middleware.js';

const app  = express();

// ─── Security Middleware ──────────────────────────────────────────────────────

app.use(helmet());
app.use(cors(corsOptions));
app.options(/.*/, cors(corsOptions));
     // Handle pre-flight for all routes

// ─── Body Parsers ─────────────────────────────────────────────────────────────

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(passport.initialize());

// ─── Health Check (unauthenticated) ──────────────────────────────────────────

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'xenon-society-backend',
  });
});

// ─── API Routes ───────────────────────────────────────────────────────────────

app.use('/api/v1/auth',          authRouter);
app.use('/api/v1/users',         userRouter);
app.use('/api/v1/programs',      programRouter);
app.use('/api/v1/events',        eventRouter);
app.use('/api/v1/registrations', registrationRouter);
app.use('/api/v1/submissions',   submissionRouter);
app.use('/api/v1/grades',        gradeRouter);
app.use('/api/v1/admin',         adminRouter);

// ─── Error Handlers (must be last) ───────────────────────────────────────────

app.use(notFoundHandler);
app.use(globalErrorHandler);

// Bootstrapping logic has been moved to server.ts

export default app;
