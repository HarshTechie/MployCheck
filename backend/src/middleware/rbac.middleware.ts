import type { NextFunction, Request, Response } from 'express';

import { Role } from '../config/constants';
import { ApiError } from '../utils/ApiError';

/**
 * Enforces that `req.user` has one of the allowed roles. Must run after
 * `requireAuth` so the principal is populated.
 *
 *   router.delete('/users/:id', requireAuth, requireRole('ADMIN'), handler)
 */
export function requireRole(...allowed: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(ApiError.unauthorized());
    }
    if (!allowed.includes(req.user.role)) {
      return next(ApiError.forbidden('Insufficient role'));
    }
    next();
  };
}

/** Allow when the principal is the resource owner OR has one of `allowed`. */
export function requireSelfOrRole(
  resolveOwnerId: (req: Request) => string | undefined,
  ...allowed: Role[]
) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) return next(ApiError.unauthorized());
    const ownerId = resolveOwnerId(req);
    if (ownerId === req.user.id || allowed.includes(req.user.role)) return next();
    next(ApiError.forbidden('Not authorized for this resource'));
  };
}
