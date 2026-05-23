import { ERROR_CODES, ErrorCode } from '../config/constants';

/**
 * Domain error type. Controllers and services throw this; the central error
 * middleware translates it into the JSON response envelope.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: ErrorCode;
  readonly details?: Record<string, unknown>;
  readonly expose: boolean;

  constructor(
    status: number,
    code: ErrorCode,
    message: string,
    options: { details?: Record<string, unknown>; expose?: boolean; cause?: unknown } = {},
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = options.details;
    this.expose = options.expose ?? status < 500;
    if (options.cause) (this as { cause?: unknown }).cause = options.cause;
    Error.captureStackTrace?.(this, ApiError);
  }

  // ── Common factory helpers (keep call-sites short and consistent) ───────
  static badRequest(message: string, details?: Record<string, unknown>): ApiError {
    return new ApiError(400, ERROR_CODES.VALIDATION_FAILED, message, { details });
  }
  static unauthorized(code: ErrorCode = ERROR_CODES.AUTH_TOKEN_INVALID, message = 'Unauthorized'): ApiError {
    return new ApiError(401, code, message);
  }
  static forbidden(message = 'Forbidden'): ApiError {
    return new ApiError(403, ERROR_CODES.AUTH_FORBIDDEN, message);
  }
  static notFound(resource = 'Resource'): ApiError {
    return new ApiError(404, ERROR_CODES.RESOURCE_NOT_FOUND, `${resource} not found`);
  }
  static conflict(message: string): ApiError {
    return new ApiError(409, ERROR_CODES.RESOURCE_CONFLICT, message);
  }
  static internal(message = 'Internal server error', cause?: unknown): ApiError {
    return new ApiError(500, ERROR_CODES.INTERNAL_ERROR, message, { expose: false, cause });
  }
}
