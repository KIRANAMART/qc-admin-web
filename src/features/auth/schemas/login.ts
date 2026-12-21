import { z } from 'zod';

const MOBILE = /^(\+91)?[6-9]\d{9}$/;

/** Email address or 10-digit Indian mobile number (optionally with +91). IAM-W1.1. */
export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, 'Enter your email or mobile number')
    .refine(
      (value) => z.email().safeParse(value).success || MOBILE.test(value),
      'Enter a valid email or 10-digit mobile number'
    ),
  // No length rule at login (only when a password is set): old passwords must still work.
  password: z.string().min(1, 'Enter your password').max(255),
  remember: z.boolean()
});

export type LoginInput = z.infer<typeof loginSchema>;

/** What /api/auth/login accepts: `remember` may be left out (scripts, older clients). */
export const loginRequestSchema = loginSchema.extend({ remember: z.boolean().default(false) });
