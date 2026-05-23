import { z } from 'zod';

import { RECORD_STATUS_VALUES } from '../../config/constants';

export const listRecordsQuery = z.object({
  search: z.string().trim().max(120).optional(),
  status: z
    .enum([...(RECORD_STATUS_VALUES as [string, ...string[]]), 'ALL'])
    .optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  sort: z.string().trim().max(40).optional(),
});

export const createRecordSchema = z.object({
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(2000).optional(),
  category: z.string().trim().min(2).max(60),
});

export const updateRecordSchema = z
  .object({
    title: z.string().trim().min(2).max(160).optional(),
    description: z.string().trim().max(2000).optional(),
    category: z.string().trim().min(2).max(60).optional(),
    status: z.enum(RECORD_STATUS_VALUES as [string, ...string[]]).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: 'At least one field is required' });

export const idParamSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id'),
});

export type ListRecordsQuery = z.infer<typeof listRecordsQuery>;
export type CreateRecordInput = z.infer<typeof createRecordSchema>;
export type UpdateRecordInput = z.infer<typeof updateRecordSchema>;
