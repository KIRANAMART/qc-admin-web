import Link from 'next/link';
import { Skeleton } from '@kiranamart/ui-web';
import { statusHint, TYPE_LABELS } from '../lib/format';
import { storeHref } from '../lib/paths';
import type { StoreListItem } from '../types';
import { StoreStatusBadge } from './store-badges';

/** STR-W2.1 below 768 px: one card per store; tapping it opens the store page. */
export function StoreCards({ stores, loading }: { stores: StoreListItem[]; loading: boolean }) {
  if (loading) {
    return (
      <ul className='flex flex-col gap-2' aria-label='Loading stores'>
        {Array.from({ length: 4 }, (_, i) => (
          <li key={i} className='flex flex-col gap-2 rounded-lg border p-3'>
            <Skeleton className='h-4 w-32' />
            <Skeleton className='h-3 w-48' />
            <Skeleton className='h-3 w-40' />
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul className='flex flex-col gap-2' aria-label='Dark stores'>
      {stores.map((store) => (
        <li key={store.id} className='rounded-lg border'>
          <Link
            href={storeHref(store.id)}
            className='hover:bg-muted/50 flex flex-col gap-1 rounded-lg p-3'
          >
            <span className='flex items-center justify-between gap-2'>
              <span className='text-sm font-semibold'>{store.name}</span>
              <StoreStatusBadge status={store.status} />
            </span>
            <span className='text-muted-foreground text-xs'>
              {store.code} · {store.city.name} · {TYPE_LABELS[store.type]}
            </span>
            <span className='text-muted-foreground text-xs empty:hidden'>{statusHint(store)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
