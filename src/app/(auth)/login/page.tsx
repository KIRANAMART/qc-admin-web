import type { Metadata } from 'next';
import { AuthHeading } from '@/features/auth/components/auth-heading';
import { LoginForm } from '@/features/auth/components/login-form';
import { safeNextPath } from '@/lib/auth/config';

export const metadata: Metadata = { title: 'Sign in | KiranaMart Admin' };

export default async function LoginPage({
  searchParams
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  return (
    <div className='flex flex-col gap-6'>
      <AuthHeading
        title='Sign in to admin'
        subtitle='Use the email or mobile number your manager registered.'
      />
      <LoginForm next={safeNextPath(next)} />
      <p className='text-muted-foreground text-center text-sm'>
        Trouble signing in? Contact your city head.
      </p>
    </div>
  );
}
