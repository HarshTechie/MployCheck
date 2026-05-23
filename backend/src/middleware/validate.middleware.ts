import type { NextFunction, Request, Response } from 'express';
import { ZodError, ZodSchema } from 'zod';

import { ApiError } from '../utils/ApiError';

type Source = 'body' | 'query' | 'params';

/**
 * Generic zod validator. Replaces the parsed value back onto the request so
 * downstream handlers consume normalized + typed data.
 *
 *   router.post('/login', validate(loginSchema, 'body'), controller.login)
 */
export function validate<TSchema extends ZodSchema>(schema: TSchema, source: Source = 'body') {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      const parsed = schema.parse(req[source]);
      // Express's query/params are read-only getters in some setups; assign carefully.
      if (source === 'body') req.body = parsed;
      else if (source === 'query') (req as { query: unknown }).query = parsed;
      else (req as { params: unknown }).params = parsed;
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        const details: Record<string, string> = {};
        for (const issue of err.issues) {
          details[issue.path.join('.') || '_'] = issue.message;
        }
        return next(ApiError.badRequest('Validation failed', details));
      }
      next(err);
    }
  };
}
