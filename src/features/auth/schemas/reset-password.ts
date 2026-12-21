import { z } from 'zod';

/**
 * Password policy (IAM-W1.2b, same as qc-backend ResetPasswordRequest): at least
 * 10 characters, upper and lower case letters, a number. "Not one of the last 3
 * passwords" can only be checked by the backend.
 */
export const PASSWORD_RULES = [
  { id: 'length', label: 'At least 10 characters', test: (v: string) => v.length >= 10 },
  {
    id: 'case',
    label: 'Upper and lower case letters',
    test: (v: string) => /[a-z]/.test(v) && /[A-Z]/.test(v)
  },
  { id: 'number', label: 'At least one number', test: (v: string) => /\d/.test(v) }
] as const;

export const passwordMeetsRules = (value: string) => PASSWORD_RULES.every((r) => r.test(value));

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1),
    password: z
      .string()
      .max(255)
      .refine(passwordMeetsRules, 'Use a password that meets all the rules below'),
    passwordConfirmation: z.string().min(1, 'Type the password again')
  })
  .refine((v) => v.password === v.passwordConfirmation, {
    message: 'Passwords do not match',
    path: ['passwordConfirmation']
  });

export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
