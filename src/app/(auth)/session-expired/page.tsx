import type { Metadata } from 'next';
import { AuthStatusCard } from '@/features/auth/components/auth-status-card';
import { safeNextPath } from '@/lib/auth/config';

export const metadata: Metadata = { title: 'Session ended | KiranaMart Admin' };

/** Shown when the session runs out or an API call answers 401 (IAM-W1.3). */
export default async function SessionExpiredPage({
  searchParams
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return (
    <AuthStatusCard
      title='Your session has ended'
      subtitle='For security, you are signed out after 8 hours without activity.'
      tone='info'
      message='Sign in again to go back to the page you were on.'
      action={{
        label: 'Sign in again',
        href: `/login?${new URLSearchParams({ next: safeNextPath(next) })}`
      }}
    />
  );
}
