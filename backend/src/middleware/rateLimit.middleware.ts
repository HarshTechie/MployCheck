import rateLimit from 'express-rate-limit';

import { env } from '../config/env';
import { ERROR_CODES } from '../config/constants';

const sharedHandler = (_req: unknown, res: { status: (n: number) => { json: (b: unknown) => unknown } }) => {
  res.status(429).json({
    success: false,
    data: null,
    error: {
      code: ERROR_CODES.RATE_LIMITED,
      message: 'Too many requests — please slow down.',
    },
  });
};

/** Generic limiter applied to the whole API. */
export const globalLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: sharedHandler,
});

/** Stricter limiter for /auth/* to slow brute-force login attempts. */
export const authLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.AUTH_RATE_LIMIT_MAX,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: sharedHandler,
});
