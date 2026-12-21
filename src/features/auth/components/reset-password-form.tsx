'use client';

import Link from 'next/link';
import { useState } from 'react';
import { FieldGroup, buttonVariants, cn } from '@kiranamart/ui-web';
import { AuthError } from '@/lib/auth/errors';
import { useAppForm } from '@/lib/form';
import { useResetPassword } from '../api/use-reset-password';
import {
  passwordMeetsRules,
  resetPasswordSchema,
  type ResetPasswordInput
} from '../schemas/reset-password';
import { AuthBanner } from './auth-banner';
import { AuthHeading } from './auth-heading';
import { BackToSignIn } from './back-to-sign-in';
import { PasswordRules } from './password-rules';

type Outcome = 'form' | 'expired' | 'changed';

/**
 * Both links are backend password tokens finished with the same call (IAM-B1/B2); only the words
 * differ. `invite` = first password of a new staff user (/set-password, 48 h link, KAN-171).
 */
export type PasswordLinkKind = 'reset' | 'invite';

const COPY = {
  reset: {
    title: 'Set a new password',
    subtitle: 'Choose a password you have not used before.',
    submit: 'Save new password',
    expiredTitle: 'This link has expired',
    expiredText: 'Reset links work for 30 minutes and only once. Ask for a new one.',
    doneTitle: 'Password changed',
    doneText: "Your new password is saved. You've been signed out on all other devices."
  },
  invite: {
    title: 'Set your password',
    subtitle: 'Welcome to KiranaMart admin. Choose a password to activate your account.',
    submit: 'Set password',
    expiredTitle: 'This invite has expired',
    expiredText:
      'Invite links work for 48 hours and only once. Ask your administrator to send a new invite.',
    doneTitle: 'Password set',
    doneText: 'Your account is active. Sign in with your work email and this password.'
  }
} as const;

/** IAM-W1.2b: new password from the email link, with a live rules checklist. */
export function ResetPasswordForm({
  token,
  kind = 'reset'
}: {
  token: string;
  kind?: PasswordLinkKind;
}) {
  const copy = COPY[kind];
  const reset = useResetPassword();
  // No token in the link at all: same screen as an expired one.
  const [outcome, setOutcome] = useState<Outcome>(token ? 'form' : 'expired');
  const [error, setError] = useState<AuthError | null>(null);

  const form = useAppForm({
    defaultValues: { token, password: '', passwordConfirmation: '' } as ResetPasswordInput,
    validators: { onSubmit: resetPasswordSchema },
    onSubmit: async ({ value }) => {
      setError(null);
      try {
        await reset.mutateAsync(value);
        setOutcome('changed');
      } catch (e) {
        const authError = e instanceof AuthError ? e : new AuthError('SERVER_ERROR');
        if (authError.code === 'RESET_TOKEN_INVALID') setOutcome('expired');
        else setError(authError);
      }
    }
  });

  if (outcome === 'expired') {
    return (
      <div className='flex flex-col gap-6'>
        <AuthHeading title={copy.expiredTitle} />
        <AuthBanner tone='warning'>{copy.expiredText}</AuthBanner>
        {/* An invited user has no password yet, so "forgot password" can't help them. */}
        {kind === 'reset' && (
          <Link href='/forgot-password' className={cn(buttonVariants({ size: 'lg' }), 'w-full')}>
            Request a new link
          </Link>
        )}
        <BackToSignIn />
      </div>
    );
  }

  if (outcome === 'changed') {
    return (
      <div className='flex flex-col gap-6'>
        <AuthHeading title={copy.doneTitle} />
        <AuthBanner tone='success'>{copy.doneText}</AuthBanner>
        <Link href='/login' className={cn(buttonVariants({ size: 'lg' }), 'w-full')}>
          Go to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className='flex flex-col gap-6'>
      <AuthHeading title={copy.title} subtitle={copy.subtitle} />
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void form.handleSubmit();
        }}
      >
        <form.Subscribe
          selector={(state) => ({
            isSubmitting: state.isSubmitting,
            password: state.values.password
          })}
        >
          {({ isSubmitting, password }) => (
            <FieldGroup>
              {error && <ErrorBanner error={error} />}
              <div className='flex flex-col gap-3'>
                <form.AppField
                  name='password'
                  children={(field) => (
                    <field.PasswordField
                      label='New password'
                      autoComplete='new-password'
                      placeholder='At least 10 characters'
                      autoFocus
                      disabled={isSubmitting}
                    />
                  )}
                />
                <PasswordRules value={password} showHistory={kind === 'reset'} />
              </div>
              <form.AppField
                name='passwordConfirmation'
                validators={{
                  onBlur: ({ value, fieldApi }) =>
                    // FieldError renders { message } objects, like Zod issues.
                    value && value !== fieldApi.form.getFieldValue('password')
                      ? { message: 'Passwords do not match' }
                      : undefined
                }}
                children={(field) => (
                  <field.PasswordField
                    label='Confirm password'
                    autoComplete='new-password'
                    placeholder='Type it again'
                    disabled={isSubmitting}
                  />
                )}
              />
              <form.AppForm>
                <form.SubmitButton
                  className='w-full'
                  size='lg'
                  disabled={!passwordMeetsRules(password)}
                >
                  {isSubmitting ? 'Saving…' : copy.submit}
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

function ErrorBanner({ error }: { error: AuthError }) {
  if (error.code === 'VALIDATION_FAILED') {
    const message =
      error.fields.password ??
      Object.values(error.fields)[0] ??
      'Check the password and try again.';
    return <AuthBanner tone='error'>{message}</AuthBanner>;
  }
  if (error.code === 'RATE_LIMITED') {
    return <AuthBanner tone='warning'>Too many attempts. Try again later.</AuthBanner>;
  }
  return (
    <AuthBanner tone='info' requestId={error.requestId}>
      Can&apos;t save right now. Try again.
    </AuthBanner>
  );
}
