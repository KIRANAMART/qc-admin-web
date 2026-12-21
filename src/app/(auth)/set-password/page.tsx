import type { Metadata } from 'next';
import { ResetPasswordForm } from '@/features/auth/components/reset-password-form';

export const metadata: Metadata = {
  title: 'Set your password | KiranaMart Admin',
  // The token is in the URL: never send it to other sites.
  referrer: 'no-referrer'
};

/**
 * KAN-171: the invite email of a new staff user links here (backend STAFF_INVITE_URL). The token is a
 * backend password token (48 h, single use); saving makes the invited user active.
 */
export default async function SetPasswordPage({
  searchParams
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return <ResetPasswordForm token={typeof token === 'string' ? token : ''} kind='invite' />;
}
