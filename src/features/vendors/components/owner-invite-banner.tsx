'use client';

import { Button, toast } from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { useResendOwnerInvite } from '../api/use-resend-owner-invite';
import type { Vendor } from '../types';

/** The owner never signed in and the link stopped working. */
export function OwnerInviteBanner({ vendor, canSend }: { vendor: Vendor; canSend: boolean }) {
  const resend = useResendOwnerInvite(vendor.id);
  const name = vendor.owner?.name ?? 'The owner';
  return (
    <AuthBanner tone='warning'>
      <p>
        <strong>The invite of {name} has expired.</strong> They never signed in, so nobody can use
        the vendor portal yet.
      </p>
      {canSend && (
        <Button
          size='sm'
          variant='outline'
          className='mt-2'
          loading={resend.isPending}
          onClick={() =>
            resend.mutate(undefined, {
              onSuccess: () => toast.success(`New link sent to ${name}. It works 48 hours.`)
            })
          }
        >
          Send new link
        </Button>
      )}
    </AuthBanner>
  );
}
