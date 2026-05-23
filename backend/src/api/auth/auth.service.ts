import { ERROR_CODES, ROLES, USER_STATUS } from '../../config/constants';
import { env } from '../../config/env';
import { RefreshToken } from '../../models/refreshToken.model';
import { PublicUser, User, UserDoc } from '../../models/user.model';
import { ApiError } from '../../utils/ApiError';
import {
  generateRefreshToken,
  hashRefreshToken,
  parseDurationMs,
  signAccessToken,
} from '../../utils/jwt';
import { hashPassword } from '../../utils/password';
import type { LoginInput, RegisterInput } from './auth.validators';

interface SessionContext {
  userAgent?: string;
  ip?: string;
}

export interface AuthResult {
  accessToken: string;
  refreshToken: string;
  refreshTokenExpiresAt: Date;
  user: PublicUser;
}

export class AuthService {
  /** Self-service registration — always creates a USER, never an ADMIN. */
  static async register(input: RegisterInput, ctx: SessionContext): Promise<AuthResult> {
    const existing = await User.findOne({
      $or: [{ userId: input.userId }, { email: input.email }],
    }).lean();
    if (existing) {
      throw ApiError.conflict('A user with this ID or email already exists');
    }

    const passwordHash = await hashPassword(input.password);
    const user = await User.create({
      userId: input.userId,
      email: input.email,
      fullName: input.fullName,
      passwordHash,
      role: ROLES.USER,
      status: USER_STATUS.ACTIVE,
      isDeleted: false,
    });

    return this.issueTokens(user, ctx);
  }

  static async login(input: LoginInput, ctx: SessionContext): Promise<AuthResult> {
    const user = await User.findOne({ userId: input.userId, isDeleted: false }).select(
      '+passwordHash',
    );

    if (!user) {
      throw new ApiError(401, ERROR_CODES.AUTH_INVALID_CREDENTIALS, 'Invalid credentials');
    }
    if (user.status !== USER_STATUS.ACTIVE) {
      throw new ApiError(403, ERROR_CODES.USER_INACTIVE, 'Account is inactive');
    }
    if (user.role !== input.role) {
      throw new ApiError(
        403,
        ERROR_CODES.AUTH_ROLE_MISMATCH,
        'Selected role does not match this account',
      );
    }

    const ok = await user.comparePassword(input.password);
    if (!ok) {
      throw new ApiError(401, ERROR_CODES.AUTH_INVALID_CREDENTIALS, 'Invalid credentials');
    }

    user.lastLoginAt = new Date();
    await user.save();

    return this.issueTokens(user, ctx);
  }

  static async refresh(rawToken: string, ctx: SessionContext): Promise<AuthResult> {
    if (!rawToken) {
      throw new ApiError(401, ERROR_CODES.AUTH_REFRESH_INVALID, 'Missing refresh token');
    }
    const tokenHash = hashRefreshToken(rawToken);
    const existing = await RefreshToken.findOne({ tokenHash });

    if (!existing || existing.revokedAt || existing.expiresAt.getTime() <= Date.now()) {
      // Reuse-detection: if the token was already revoked, kill the whole family.
      if (existing?.revokedAt) {
        await RefreshToken.updateMany(
          { userId: existing.userId, revokedAt: null },
          { revokedAt: new Date() },
        );
      }
      throw new ApiError(401, ERROR_CODES.AUTH_REFRESH_INVALID, 'Refresh token rejected');
    }

    const user = await User.findOne({ _id: existing.userId, isDeleted: false });
    if (!user || user.status !== USER_STATUS.ACTIVE) {
      throw new ApiError(401, ERROR_CODES.AUTH_REFRESH_INVALID, 'User unavailable');
    }

    // Rotate: revoke the used token, issue a fresh pair.
    const nextPair = await this.issueTokens(user, ctx);

    existing.revokedAt = new Date();
    const nextHash = hashRefreshToken(nextPair.refreshToken);
    const replacement = await RefreshToken.findOne({ tokenHash: nextHash });
    if (replacement) existing.replacedById = replacement._id;
    await existing.save();

    return nextPair;
  }

  static async logout(rawToken: string | undefined): Promise<void> {
    if (!rawToken) return;
    const tokenHash = hashRefreshToken(rawToken);
    await RefreshToken.updateOne({ tokenHash, revokedAt: null }, { revokedAt: new Date() });
  }

  static async getMe(userId: string): Promise<PublicUser> {
    const user = await User.findOne({ _id: userId, isDeleted: false });
    if (!user) throw ApiError.notFound('User');
    return user.toPublicJSON();
  }

  // ── Internal ──────────────────────────────────────────────────────────
  private static async issueTokens(user: UserDoc, ctx: SessionContext): Promise<AuthResult> {
    const accessToken = signAccessToken({
      id: user._id.toString(),
      userId: user.userId,
      role: user.role,
    });

    const { token: refreshToken, hash: tokenHash } = generateRefreshToken();
    const expiresAt = new Date(Date.now() + parseDurationMs(env.JWT_REFRESH_TTL));

    await RefreshToken.create({
      userId: user._id,
      tokenHash,
      userAgent: ctx.userAgent?.slice(0, 200),
      ip: ctx.ip,
      expiresAt,
    });

    return {
      accessToken,
      refreshToken,
      refreshTokenExpiresAt: expiresAt,
      user: user.toPublicJSON(),
    };
  }
}
