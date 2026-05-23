import type { ErrorRequestHandler } from 'express';
import { MongoServerError } from 'mongodb';
import mongoose from 'mongoose';

import { ERROR_CODES } from '../config/constants';
import { isProd } from '../config/env';
import { logger } from '../config/logger';
import { ApiError } from '../utils/ApiError';
import { fail } from '../utils/response';

/**
 * Last middleware in the chain — translates anything thrown into the JSON
 * envelope. Mongoose validation, Mongo duplicate keys, and ApiError instances
 * each map to a stable shape and HTTP status.
 */
export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  // Normalize to ApiError
  let apiError: ApiError;

  if (err instanceof ApiError) {
    apiError = err;
  } else if (err instanceof mongoose.Error.ValidationError) {
    const details: Record<string, string> = {};
    for (const [path, e] of Object.entries(err.errors)) {
      details[path] = e.message;
    }
    apiError = ApiError.badRequest('Validation failed', details);
  } else if (err instanceof mongoose.Error.CastError) {
    apiError = ApiError.badRequest(`Invalid ${err.path}`, { [err.path]: err.message });
  } else if (err instanceof MongoServerError && err.code === 11000) {
    const field = Object.keys(err.keyValue ?? {})[0] ?? 'field';
    apiError = ApiError.conflict(`Duplicate value for "${field}"`);
  } else {
    apiError = ApiError.internal(
      isProd ? 'Internal server error' : (err as Error)?.message ?? 'Internal server error',
      err,
    );
  }

  if (apiError.status >= 500) {
    logger.error({ err, path: req.originalUrl, method: req.method }, '[error] 5xx');
  } else {
    logger.warn(
      { code: apiError.code, status: apiError.status, path: req.originalUrl, method: req.method },
      '[error] handled',
    );
  }

  const message = apiError.expose ? apiError.message : 'Something went wrong';
  fail(res, apiError.status, apiError.code ?? ERROR_CODES.INTERNAL_ERROR, message, apiError.details);
};
