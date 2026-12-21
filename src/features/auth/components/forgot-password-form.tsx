'use client';

import { useState } from 'react';
import { Button, FieldGroup } from '@kiranamart/ui-web';
import { AuthError } from '@/lib/auth/errors';
import { useAppForm } from '@/lib/form';
import { useForgotPassword } from '../api/use-forgot-password';
import { formatSeconds, minutesText, useCountdown } from '../hooks/use-countdown';
import { forgotPasswordSchema, type ForgotPasswordInput } from '../schemas/forgot-password';
import { AuthBanner } from './auth-banner';
import { AuthHeading } from './auth-heading';
import { BackToSignIn } from './back-to-sign-in';

/** IAM-W1.2a: resend unlocks after 60 seconds (backend allows 3 links per hour). */
export const RESEND_AFTER_SECONDS = 60;

const defaultValues: ForgotPasswordInput = { email: '' };

/** Asks for a reset link; the answer never says whether the account exists. */
export function ForgotPasswordForm() {
  const request = useForgotPassword();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<AuthError | null>(null);
  const resend = useCountdown();
  const limited = useCountdown();

  async function send(email: string) {
    setError(null);
    try {
      await request.mutateAsync({ email });
      setSentTo(email);
      resend.start(RESEND_AFTER_SECONDS);
    } catch (e) {
      const authError = e instanceof AuthError ? e : new AuthError('SERVER_ERROR');
      setError(authError);
      if (authError.code === 'RATE_LIMITED') limited.start(authError.retryAfter ?? 3600);
    }
  }

  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: forgotPasswordSchema },
    onSubmit: ({ value }) => send(forgotPasswordSchema.parse(value).email)
  });

  if (sentTo) {
    return (
      <div className='flex flex-col gap-6'>
        <AuthHeading title='Check your email' />
        <AuthBanner tone='success'>
          If an account exists for {sentTo}, we&apos;ve sent a reset link. The link works for 30
          minutes and only once.
        </AuthBanner>
        {error && <ErrorBanner error={error} secondsLeft={limited.secondsLeft} />}
        <Button
          size='lg'
          className='w-full'
          loading={request.isPending}
          disabled={resend.secondsLeft > 0 || limited.secondsLeft > 0 || request.isPending}
          onClick={() => void send(sentTo)}
        >
          {resend.secondsLeft > 0
            ? `Resend link in ${formatSeconds(resend.secondsLeft)}`
            : 'Resend link'}
        </Button>
        <BackToSignIn />
      </div>
    );
  }

  return (
    <div className='flex flex-col gap-6'>
      <AuthHeading
        title='Forgot your password?'
        subtitle='Enter your work email. We will send a link to set a new password.'
      />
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
              {error && <ErrorBanner error={error} secondsLeft={limited.secondsLeft} />}
              <form.AppField
                name='email'
                children={(field) => (
                  <field.TextField
                    label='Work email'
                    type='email'
                    autoComplete='email'
                    placeholder='you@kiranamart.in'
                    autoFocus
                    disabled={isSubmitting}
                  />
                )}
              />
              <form.AppForm>
                <form.SubmitButton className='w-full' size='lg' disabled={limited.secondsLeft > 0}>
                  {isSubmitting ? 'Sending…' : 'Send reset link'}
                </form.SubmitButton>
              </form.AppForm>
            </FieldGroup>
          )}
        </form.Subscribe>
      </form>
      <BackToSignIn />
    </div>
  );
}

function ErrorBanner({ error, secondsLeft }: { error: AuthError; secondsLeft: number }) {
  if (error.code === 'RATE_LIMITED') {
    return (
      <AuthBanner tone='warning'>
        Too many reset requests.
        {secondsLeft > 0 ? ` Try again in ${minutesText(secondsLeft)}.` : ' You can try again now.'}
      </AuthBanner>
    );
  }
  return (
    <AuthBanner tone='info' requestId={error.requestId}>
      Can&apos;t reach the server. Try again in a moment.
    </AuthBanner>
  );
}
