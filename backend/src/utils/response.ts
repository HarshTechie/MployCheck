import type { Response } from 'express';

import { ErrorCode } from '../config/constants';

export interface ApiMeta {
  page?: number;
  limit?: number;
  total?: number;
  [key: string]: unknown;
}

interface SuccessPayload<T> {
  success: true;
  data: T;
  error: null;
  meta?: ApiMeta;
}

interface ErrorPayload {
  success: false;
  data: null;
  error: {
    code: ErrorCode | string;
    message: string;
    details?: Record<string, unknown>;
  };
}

export function ok<T>(res: Response, data: T, meta?: ApiMeta): Response {
  const body: SuccessPayload<T> = { success: true, data, error: null };
  if (meta) body.meta = meta;
  return res.status(200).json(body);
}

export function created<T>(res: Response, data: T): Response {
  return res.status(201).json({ success: true, data, error: null } satisfies SuccessPayload<T>);
}

export function noContent(res: Response): Response {
  return res.status(204).send();
}

export function fail(
  res: Response,
  status: number,
  code: ErrorCode | string,
  message: string,
  details?: Record<string, unknown>,
): Response {
  const body: ErrorPayload = {
    success: false,
    data: null,
    error: { code, message, ...(details ? { details } : {}) },
  };
  return res.status(status).json(body);
}
