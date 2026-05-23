import type { NextFunction, Request, Response } from 'express';

import { env, isProd } from '../config/env';

/**
 * Adds a random delay between [min, max] ms to non-auth requests in dev.
 * Lets the frontend exercise loaders and skeleton states without throttling
 * the browser. No-op in production or when SIMULATE_LATENCY=false.
 */
export function simulateLatency(req: Request, _res: Response, next: NextFunction): void {
  if (isProd || !env.SIMULATE_LATENCY) return next();

  // Don't delay auth — sign-in should feel snappy.
  if (req.path.startsWith('/auth')) return next();

  const min = env.SIMULATE_LATENCY_MIN_MS;
  const max = Math.max(min, env.SIMULATE_LATENCY_MAX_MS);
  const wait = min + Math.floor(Math.random() * (max - min + 1));

  setTimeout(next, wait);
}
