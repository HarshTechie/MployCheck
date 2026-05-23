import { z } from 'zod';

import { ROLE_VALUES, USER_STATUS } from '../../config/constants';

export const listUsersQuery = z.object({
  search: z.string().trim().max(120).optional(),
  role: z.enum(ROLE_VALUES as [string, ...string[]]).optional(),
  status: z.enum(Object.values(USER_STATUS) as [string, ...string[]]).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  sort: z.string().trim().max(40).optional(),
});

export const createUserSchema = z.object({
  userId: z.string().trim().min(3).max(32).regex(/^[a-zA-Z0-9._-]{3,32}$/),
  email: z.string().trim().toLowerCase().email().max(160),
  password: z
    .string()
    .min(8)
    .max(128)
    .regex(/[A-Z]/, 'Must include an uppercase letter')
    .regex(/[a-z]/, 'Must include a lowercase letter')
    .regex(/\d/, 'Must include a digit'),
  fullName: z.string().trim().min(2).max(80),
  role: z.enum(ROLE_VALUES as [string, ...string[]]),
  status: z.enum(Object.values(USER_STATUS) as [string, ...string[]]).optional(),
  avatarUrl: z.string().url().optional(),
});

export const updateUserSchema = z
  .object({
    email: z.string().trim().toLowerCase().email().max(160).optional(),
    fullName: z.string().trim().min(2).max(80).optional(),
    role: z.enum(ROLE_VALUES as [string, ...string[]]).optional(),
    status: z.enum(Object.values(USER_STATUS) as [string, ...string[]]).optional(),
    avatarUrl: z.string().url().nullable().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: 'At least one field is required' });

export const idParamSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id'),
});

export type ListUsersQuery = z.infer<typeof listUsersQuery>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
