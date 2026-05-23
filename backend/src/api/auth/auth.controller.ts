import type { CookieOptions, Request } from 'express';

import { env } from '../../config/env';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { created, noContent, ok } from '../../utils/response';
import { AuthService } from './auth.service';

const REFRESH_COOKIE_NAME = 'vf_refresh';

function refreshCookieOptions(expiresAt?: Date): CookieOptions {
  return {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAMESITE,
    domain: env.COOKIE_DOMAIN,
    path: '/api/v1/auth',
    ...(expiresAt ? { expires: expiresAt } : {}),
  };
}

function sessionContext(req: Request) {
  return {
    userAgent: req.header('user-agent') ?? undefined,
    ip: req.ip,
  };
}

export const AuthController = {
  register: asyncHandler(async (req, res) => {
    const result = await AuthService.register(req.body, sessionContext(req));
    res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, refreshCookieOptions(result.refreshTokenExpiresAt));
    return created(res, { accessToken: result.accessToken, user: result.user });
  }),

  login: asyncHandler(async (req, res) => {
    const result = await AuthService.login(req.body, sessionContext(req));
    res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, refreshCookieOptions(result.refreshTokenExpiresAt));
    return ok(res, { accessToken: result.accessToken, user: result.user });
  }),

  refresh: asyncHandler(async (req, res) => {
    const raw = (req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined) ?? '';
    const result = await AuthService.refresh(raw, sessionContext(req));
    res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, refreshCookieOptions(result.refreshTokenExpiresAt));
    return ok(res, { accessToken: result.accessToken, user: result.user });
  }),

  logout: asyncHandler(async (req, res) => {
    const raw = (req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined) ?? undefined;
    await AuthService.logout(raw);
    res.clearCookie(REFRESH_COOKIE_NAME, refreshCookieOptions());
    return noContent(res);
  }),

  me: asyncHandler(async (req, res) => {
    if (!req.user) throw ApiError.unauthorized();
    const user = await AuthService.getMe(req.user.id);
    return ok(res, user);
  }),
};
