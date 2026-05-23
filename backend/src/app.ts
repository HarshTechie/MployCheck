// Side-effect import — registers the `req.user` / `req.requestId` global
// type augmentations defined in src/types/express.ts.
import './types/express';

import compression from 'compression';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { randomUUID } from 'node:crypto';

import { activityRouter } from './api/activity/activity.routes';
import { analyticsRouter } from './api/analytics/analytics.routes';
import { authRouter } from './api/auth/auth.routes';
import { recordsRouter } from './api/records/records.routes';
import { usersRouter } from './api/users/users.routes';
import { corsOrigins, env, isDev } from './config/env';
import { logger } from './config/logger';
import { simulateLatency } from './middleware/delay.middleware';
import { errorHandler } from './middleware/error.middleware';
import { notFound } from './middleware/notFound.middleware';
import { globalLimiter } from './middleware/rateLimit.middleware';
import { ok } from './utils/response';

export function buildApp(): Express {
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // ── Cross-cutting ────────────────────────────────────────────────────
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    cors({
      origin(origin, cb) {
        // Allow same-origin / curl (no Origin header) plus the configured allowlist.
        if (!origin || corsOrigins.includes(origin)) return cb(null, true);
        cb(new Error(`Origin ${origin} not allowed by CORS`));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    }),
  );
  app.use(compression());
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());

  // Request id — carried into logs + echoed back in the response header.
  app.use((req: Request, res: Response, next: NextFunction) => {
    const incoming = req.header('x-request-id');
    req.requestId = incoming && /^[\w-]{1,80}$/.test(incoming) ? incoming : randomUUID();
    res.setHeader('x-request-id', req.requestId);
    next();
  });

  // HTTP access log — pretty in dev, JSON-ish concise in prod.
  app.use(
    morgan(isDev ? 'dev' : 'combined', {
      stream: { write: (line) => logger.info(line.trim()) },
    }),
  );

  // ── Health / liveness (outside /api prefix so probes don't need auth) ─
  app.get('/health', (_req, res) => ok(res, { status: 'ok', env: env.NODE_ENV, uptime: process.uptime() }));

  // ── API ──────────────────────────────────────────────────────────────
  const api = express.Router();

  api.use(globalLimiter);
  api.use(simulateLatency);

  api.use('/auth', authRouter);
  api.use('/users', usersRouter);
  api.use('/records', recordsRouter);
  api.use('/analytics', analyticsRouter);
  api.use('/activity', activityRouter);

  app.use(env.API_PREFIX, api);

  // ── Fallbacks ────────────────────────────────────────────────────────
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
