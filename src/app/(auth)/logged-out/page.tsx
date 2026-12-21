import type { Metadata } from 'next';
import { AuthStatusCard } from '@/features/auth/components/auth-status-card';

export const metadata: Metadata = { title: 'Signed out | KiranaMart Admin' };

/** After Sign out (IAM-W1.3); ?reason=revoked when the session was ended elsewhere. */
export default async function LoggedOutPage({
  searchParams
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const { reason } = await searchParams;
  return reason === 'revoked' ? (
    <AuthStatusCard
      title="You've been signed out"
      tone='warning'
      message='Your access was changed or your password was reset. Sign in again to continue.'
      action={{ label: 'Sign in', href: '/login' }}
    />
  ) : (
    <AuthStatusCard
      title="You've signed out"
      tone='success'
      message='You have been signed out of KiranaMart Admin on this device.'
      action={{ label: 'Sign in', href: '/login' }}
    />
  );
}
