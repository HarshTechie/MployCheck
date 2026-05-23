import crypto from 'node:crypto';
import jwt, { JwtPayload, SignOptions } from 'jsonwebtoken';

import { env } from '../config/env';
import { Role } from '../config/constants';
import { ApiError } from './ApiError';

export interface AccessTokenClaims extends JwtPayload {
  sub: string;
  userId: string;
  role: Role;
}

const ACCESS_OPTS: SignOptions = {
  expiresIn: env.JWT_ACCESS_TTL as SignOptions['expiresIn'],
  audience: 'verifyflow-client',
  issuer: 'verifyflow-api',
};

export function signAccessToken(
  user: { id: string; userId: string; role: Role },
): string {
  const payload: AccessTokenClaims = {
    sub: user.id,
    userId: user.userId,
    role: user.role,
  };
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, ACCESS_OPTS);
}

export function verifyAccessToken(token: string): AccessTokenClaims {
  try {
    return jwt.verify(token, env.JWT_ACCESS_SECRET, {
      audience: 'verifyflow-client',
      issuer: 'verifyflow-api',
    }) as AccessTokenClaims;
  } catch (err) {
    const message =
      (err as Error).name === 'TokenExpiredError' ? 'Access token expired' : 'Invalid access token';
    throw new ApiError(401, 'AUTH_TOKEN_INVALID', message, { expose: true, cause: err });
  }
}

/**
 * Refresh tokens are opaque random strings — not JWTs. We store only the
 * SHA-256 hash in MongoDB so the raw value never lives at rest. The token's
 * lifetime is enforced by the DB record's `expiresAt`.
 */
export function generateRefreshToken(): { token: string; hash: string } {
  const token = crypto.randomBytes(48).toString('base64url');
  const hash = crypto.createHash('sha256').update(token).digest('hex');
  return { token, hash };
}

export function hashRefreshToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/** Convert a duration like "15m"/"7d" into ms. Mirrors the JWT short-form. */
export function parseDurationMs(input: string): number {
  const match = /^(\d+)([smhd])$/.exec(input.trim());
  if (!match) throw new Error(`Invalid duration: ${input}`);
  const value = Number(match[1]);
  const unit = match[2];
  const mult = unit === 's' ? 1_000 : unit === 'm' ? 60_000 : unit === 'h' ? 3_600_000 : 86_400_000;
  return value * mult;
}
