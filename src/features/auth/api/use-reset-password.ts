'use client';

import { useMutation } from '@tanstack/react-query';
import type { AuthError } from '@/lib/auth/errors';
import type { ResetPasswordInput } from '../schemas/reset-password';
import { OWN_ERRORS, postAuth } from './post-auth';

/** Sets a new password with the token from the email link. Signs out every session. */
export function useResetPassword() {
  return useMutation<void, AuthError, ResetPasswordInput>({
    mutationFn: (input) => postAuth('/api/auth/reset-password', input),
    meta: OWN_ERRORS
  });
}
