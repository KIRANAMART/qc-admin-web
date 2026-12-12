import { z } from 'zod';

/** Email address or 10-digit Indian mobile number (optionally with +91). */
export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, 'Enter your email or mobile number')
    .refine(
      (value) => z.email().safeParse(value).success || /^(\+91)?[6-9]\d{9}$/.test(value),
      'Enter a valid email or 10-digit mobile number'
    ),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128)
});

export type LoginInput = z.infer<typeof loginSchema>;
