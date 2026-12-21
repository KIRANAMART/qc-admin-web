'use client';

import { Button, toast } from '@kiranamart/ui-web';
import { ApiError } from '@/lib/api/api-error';
import { useResendStaffInvite } from '../api/use-resend-staff-invite';
import type { StaffUser } from '../types';

/** KAN-171: emails a fresh set-password link to a user who hasn't set a password yet. */
export function ResendInviteButton({ user }: { user: StaffUser }) {
  const resend = useResendStaffInvite(user.id);

  const onClick = async () => {
    try {
      await resend.mutateAsync();
    } catch (error) {
      const requestId = error instanceof ApiError ? error.requestId : undefined;
      toast.error(error instanceof ApiError ? error.message : 'Could not send the invite.', {
        description: requestId ? `Request id ${requestId}` : undefined
      });
      return;
    }
    toast.success(`New invite sent to ${user.email}`, {
      description: 'The link works for 48 hours. The previous link no longer works.'
    });
  };

  return (
    <Button variant='outline' disabled={resend.isPending} onClick={() => void onClick()}>
      {resend.isPending ? 'Sending…' : 'Resend invite'}
    </Button>
  );
}
