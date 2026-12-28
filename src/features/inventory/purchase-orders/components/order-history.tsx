import { formatWhen } from '@/features/audit-log/lib/format';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import type { PurchaseOrderDetail } from '../../types';
import { eventText } from '../lib/order-text';

/** Who did what, the newest first. */
export function OrderHistory({ history }: Pick<PurchaseOrderDetail, 'history'>) {
  return (
    <InfoCard title='What happened'>
      <ol className='flex flex-col divide-y text-sm'>
        {history.toReversed().map((event) => (
          <li key={`${event.at}-${event.type}`} className='flex flex-col py-2 first:pt-0 last:pb-0'>
            <span className='break-words'>
              <strong className='font-medium'>{event.actor_name ?? 'System'}</strong>{' '}
              {eventText(event)}
            </span>
            <span className='text-muted-foreground text-xs'>{formatWhen(event.at)}</span>
          </li>
        ))}
      </ol>
    </InfoCard>
  );
}
