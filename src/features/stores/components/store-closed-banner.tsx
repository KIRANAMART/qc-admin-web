import { AuthBanner } from '@/features/auth/components/auth-banner';
import { formatDateTime } from '@/features/staff-users/lib/format';
import { REASON_LABELS } from '../lib/format';
import type { Store } from '../types';

/** Who closed the store, when and why. Only the switch opens it again. */
export function StoreClosedBanner({ store }: { store: Store }) {
  const last = store.recent_status_changes[0];
  if (store.status !== 'closed' || last?.status !== 'closed') return null;
  const parts = [
    last.reason && `${REASON_LABELS[last.reason]}.`,
    last.note && `"${last.note}".`,
    last.changed_by && `By ${last.changed_by}.`
  ].filter(Boolean);
  return (
    <AuthBanner tone='error'>
      <p>
        <strong>Closed since {formatDateTime(last.changed_at)}.</strong> {parts.join(' ')}
      </p>
    </AuthBanner>
  );
}
