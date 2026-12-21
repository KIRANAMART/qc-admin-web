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

/** IAM-W1.2b: new password from the email link, with a live rules checklist. */
export function ResetPasswordForm({ token }: { token: string }) {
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
        <AuthHeading title='This link has expired' />
        <AuthBanner tone='warning'>
          Reset links work for 30 minutes and only once. Ask for a new one.
        </AuthBanner>
        <Link href='/forgot-password' className={cn(buttonVariants({ size: 'lg' }), 'w-full')}>
          Request a new link
        </Link>
        <BackToSignIn />
      </div>
    );
  }

  if (outcome === 'changed') {
    return (
      <div className='flex flex-col gap-6'>
        <AuthHeading title='Password changed' />
        <AuthBanner tone='success'>
          Your new password is saved. You&apos;ve been signed out on all other devices.
        </AuthBanner>
        <Link href='/login' className={cn(buttonVariants({ size: 'lg' }), 'w-full')}>
          Go to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className='flex flex-col gap-6'>
      <AuthHeading
        title='Set a new password'
        subtitle='Choose a password you have not used before.'
      />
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
                <PasswordRules value={password} />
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
                  {isSubmitting ? 'Saving…' : 'Save new password'}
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
