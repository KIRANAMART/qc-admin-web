'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { FieldGroup } from '@kiranamart/ui-web';
import { AuthError } from '@/lib/auth/errors';
import { useAppForm } from '@/lib/form';
import { useLogin } from '../api/use-login';
import { formatSeconds, minutesText, useCountdown } from '../hooks/use-countdown';
import { loginSchema, type LoginInput } from '../schemas/login';
import { AuthBanner, type BannerTone } from './auth-banner';

const defaultValues: LoginInput = { identifier: '', password: '', remember: false };

interface Problem {
  code: AuthError['code'];
  tone: BannerTone;
  message: string;
  requestId?: string;
}

function describe(error: AuthError): Problem {
  const retryAfter = error.retryAfter ?? 0;
  switch (error.code) {
    case 'INVALID_CREDENTIALS':
      return { code: error.code, tone: 'error', message: 'Email or password is incorrect.' };
    case 'ACCOUNT_LOCKED':
      return {
        code: error.code,
        tone: 'warning',
        message: `This account is locked for ${minutesText(retryAfter || 900)} after 5 failed tries. Reset your password or ask your city head to unlock it.`
      };
    case 'RATE_LIMITED':
      return {
        code: error.code,
        tone: 'warning',
        message: 'Too many sign-in attempts from this device.'
      };
    default:
      return {
        code: 'SERVER_ERROR',
        tone: 'info',
        message: "Can't reach the server. Check your connection and try again.",
        requestId: error.requestId
      };
  }
}

/** IAM-W1.1 admin login: email or mobile + password, Remember me, every error state. */
export function LoginForm({ next }: { next: string }) {
  const router = useRouter();
  const login = useLogin();
  const [problem, setProblem] = useState<Problem | null>(null);
  const { secondsLeft, start } = useCountdown();

  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: loginSchema },
    onSubmit: async ({ value }) => {
      setProblem(null);
      try {
        await login.mutateAsync(value);
      } catch (error) {
        const authError = error instanceof AuthError ? error : new AuthError('SERVER_ERROR');
        setProblem(describe(authError));
        if (authError.code === 'RATE_LIMITED' || authError.code === 'ACCOUNT_LOCKED') {
          start(authError.retryAfter ?? 60);
        }
        if (authError.code === 'INVALID_CREDENTIALS') {
          form.resetField('password');
          document.getElementById('password')?.focus();
        }
        return;
      }
      // Tokens arrive as httpOnly cookies; nothing is stored in the browser by our code.
      router.replace(next);
      router.refresh();
    }
  });

  const waiting = secondsLeft > 0 && problem !== null && problem.code !== 'INVALID_CREDENTIALS';
  const rateLimited = waiting && problem?.code === 'RATE_LIMITED';

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(isSubmitting) => (
          <FieldGroup>
            {problem && (
              <AuthBanner tone={problem.tone} requestId={problem.requestId}>
                {problem.message}
                {rateLimited && ` Try again in ${formatSeconds(secondsLeft)}.`}
              </AuthBanner>
            )}
            <form.AppField
              name='identifier'
              children={(field) => (
                <field.TextField
                  label='Email or mobile number'
                  autoComplete='username'
                  placeholder='you@kiranamart.in or 98XXXXXXXX'
                  autoFocus
                  disabled={isSubmitting}
                />
              )}
            />
            <form.AppField
              name='password'
              children={(field) => (
                <field.PasswordField
                  label='Password'
                  autoComplete='current-password'
                  placeholder='Enter password'
                  disabled={isSubmitting}
                />
              )}
            />
            <div className='flex items-center justify-between gap-4'>
              <form.AppField
                name='remember'
                children={(field) => (
                  <field.CheckboxField label='Remember me for 30 days' disabled={isSubmitting} />
                )}
              />
              <Link
                href='/forgot-password'
                className='text-primary shrink-0 text-sm font-medium underline-offset-4 hover:underline'
              >
                Forgot password?
              </Link>
            </div>
            <form.AppForm>
              <form.SubmitButton className='w-full' size='lg' disabled={waiting}>
                {isSubmitting
                  ? 'Signing in…'
                  : rateLimited
                    ? `Try again in ${formatSeconds(secondsLeft)}`
                    : 'Sign in'}
              </form.SubmitButton>
            </form.AppForm>
          </FieldGroup>
        )}
      </form.Subscribe>
    </form>
  );
}
