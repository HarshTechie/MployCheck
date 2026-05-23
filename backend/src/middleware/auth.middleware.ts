import type { NextFunction, Request, Response } from 'express';

import { ERROR_CODES } from '../config/constants';
import { ApiError } from '../utils/ApiError';
import { verifyAccessToken } from '../utils/jwt';

const BEARER_PREFIX = 'Bearer ';

/**
 * Reads `Authorization: Bearer <jwt>`, verifies signature + audience + issuer,
 * and attaches the decoded principal to `req.user`. Returns 401 on any failure.
 */
export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.header('Authorization') ?? req.header('authorization');
  if (!header?.startsWith(BEARER_PREFIX)) {
    return next(
      new ApiError(401, ERROR_CODES.AUTH_TOKEN_MISSING, 'Authorization header missing'),
    );
  }

  const token = header.slice(BEARER_PREFIX.length).trim();
  if (!token) {
    return next(
      new ApiError(401, ERROR_CODES.AUTH_TOKEN_MISSING, 'Authorization header missing'),
    );
  }

  const claims = verifyAccessToken(token);
  req.user = {
    id: claims.sub,
    userId: claims.userId,
    role: claims.role,
  };

  next();
}
