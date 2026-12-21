import { z } from 'zod';

/** IAM-W1.2a: reset links go by email only (not mobile). */
export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, 'Enter your work email')
    .pipe(z.email('Enter a valid email address'))
});

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
