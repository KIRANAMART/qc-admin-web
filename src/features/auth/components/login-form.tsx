'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { FieldGroup } from '@/components/ui/field';
import { useAppForm } from '@/lib/form';
import { loginSchema, type LoginInput } from '../schemas';

const defaultValues: LoginInput = { identifier: '', password: '' };

export function LoginForm({ next }: { next: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: loginSchema },
    onSubmit: async ({ value }) => {
      setError(null);
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(value)
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { message?: string } | null;
        setError(body?.message ?? 'Login failed. Please try again.');
        return;
      }
      // Tokens arrive as httpOnly cookies; nothing is stored in the browser by our code.
      router.replace(next);
      router.refresh();
    }
  });

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        form.handleSubmit();
      }}
    >
      <FieldGroup>
        {error && (
          <Alert variant='destructive' role='alert'>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <form.AppField
          name='identifier'
          children={(field) => (
            <field.TextField
              label='Email or mobile number'
              autoComplete='username'
              placeholder='you@kiranamart.in or 98XXXXXXXX'
              required
            />
          )}
        />
        <form.AppField
          name='password'
          children={(field) => (
            <field.TextField
              label='Password'
              type='password'
              autoComplete='current-password'
              required
            />
          )}
        />
        <form.AppForm>
          <form.SubmitButton className='w-full'>Sign in</form.SubmitButton>
        </form.AppForm>
      </FieldGroup>
    </form>
  );
}
