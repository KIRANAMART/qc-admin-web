import { AuthBanner } from '@/features/auth/components/auth-banner';
import { formatDateTime } from '@/features/staff-users/lib/format';
import { openOrdersText, suspendReasonText } from '../lib/format';
import type { Vendor } from '../types';

/** On every tab: who suspended the vendor, when and why, and what that means. */
export function SuspendedBanner({ vendor }: { vendor: Vendor }) {
  const { suspension, open_orders: openOrders } = vendor;
  const reason = suspension && suspendReasonText(suspension);
  return (
    <AuthBanner tone='error'>
      <p>
        <strong>
          Suspended
          {suspension?.by_name && ` by ${suspension.by_name}`}
          {suspension && `, ${formatDateTime(suspension.happened_at)}`}.
        </strong>{' '}
        {reason && `${reason}. `}Staff can&apos;t sign in and products are hidden.
        {openOrders > 0 && ` ${openOrdersText(openOrders)}.`}
      </p>
      {suspension?.note && <p>Internal note: &quot;{suspension.note}&quot;</p>}
    </AuthBanner>
  );
}
