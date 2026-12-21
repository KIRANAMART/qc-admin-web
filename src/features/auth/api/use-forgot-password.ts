'use client';

import { useMutation } from '@tanstack/react-query';
import type { AuthError } from '@/lib/auth/errors';
import type { ForgotPasswordInput } from '../schemas/forgot-password';
import { OWN_ERRORS, postAuth } from './post-auth';

/** Asks for a reset link. Succeeds the same way whether or not the account exists. */
export function useForgotPassword() {
  return useMutation<void, AuthError, ForgotPasswordInput>({
    mutationFn: (input) => postAuth('/api/auth/forgot-password', input),
    meta: OWN_ERRORS
  });
}
