import Link from 'next/link';
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@kiranamart/ui-web';
import { formatDateTime } from '@/features/staff-users/lib/format';
import { changeText } from '../lib/format';
import { storeHistoryHref } from '../lib/paths';
import type { Store } from '../types';

/** The last 3 times the store was opened or closed; the audit log has all of them. */
export function StoreHistoryCard({ store, canViewAll }: { store: Store; canViewAll: boolean }) {
  const changes = store.recent_status_changes;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Open and close history</CardTitle>
        {canViewAll && changes.length > 0 && (
          <CardAction>
            <Link
              href={storeHistoryHref(store.id)}
              className='text-primary font-medium hover:underline'
            >
              See all
            </Link>
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        {changes.length === 0 ? (
          <p className='text-muted-foreground'>
            No changes yet. Opening and closing will be listed here.
          </p>
        ) : (
          <ol className='divide-y'>
            {changes.map((change) => (
              <li key={change.changed_at} className='flex flex-col gap-0.5 py-2 first:pt-0'>
                <span>
                  <span className='font-medium'>
                    {change.status === 'open' ? 'Opened' : 'Closed'}
                  </span>{' '}
                  {changeText(change)}
                </span>
                <time dateTime={change.changed_at} className='text-muted-foreground text-xs'>
                  {formatDateTime(change.changed_at)}
                </time>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
