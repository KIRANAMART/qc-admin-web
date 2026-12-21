'use client';

import { useMutation } from '@tanstack/react-query';
import type { AuthError } from '@/lib/auth/errors';
import type { LoginInput } from '../schemas/login';
import { OWN_ERRORS, postAuth } from './post-auth';

/** Signs in; the session arrives as httpOnly cookies (nothing is stored by our code). */
export function useLogin() {
  return useMutation<void, AuthError, LoginInput>({
    mutationFn: (input) => postAuth('/api/auth/login', input),
    meta: OWN_ERRORS
  });
}
