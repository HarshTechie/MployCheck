import { z } from 'zod';

import { ROLE_VALUES } from '../../config/constants';

export const loginSchema = z.object({
  userId: z.string().trim().min(3).max(32).regex(/^[a-zA-Z0-9._-]{3,32}$/),
  password: z.string().min(6).max(128),
  role: z.enum(ROLE_VALUES as [string, ...string[]]),
});

export const registerSchema = z.object({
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
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
