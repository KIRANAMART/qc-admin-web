'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Button, buttonVariants } from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { formatWhen } from '@/features/audit-log/lib/format';
import { FormSkeleton } from '@/features/catalog-masters/shared/components/form-skeleton';
import { MasterPanel } from '@/features/catalog-masters/shared/components/master-panel';
import { formatPaise } from '@/features/products/lib/money';
import { LoadError } from '@/features/staff-users/components/load-error';
import { cn } from '@/lib/utils';
import { storeName } from '../../shared/lib/pack-size';
import { pricesHref } from '../../shared/lib/paths';
import type { PriceStore, PricingAbilities } from '../../types';
import { usePriceHistory } from '../api/use-price-history';
import { changedBy, SOURCE_LABELS } from '../lib/change-text';
import { CursorButtons } from './cursor-buttons';
import { PriceMove } from './price-move';

/** One product in one store, or one product of a vendor. */
export type HistoryItem =
  | { kind: 'store'; packSizeId: string; store: PriceStore }
  | { kind: 'vendor'; listingId: string };

/** One product has no limit of days; this is before the first price. */
const BEGINNING = '2020-01-01';

/** "Prices of this product": every price it had, with the lowest one of the last 30 days. */
export function ProductHistoryPanel({
  item,
  abilities,
  onClose
}: {
  item: HistoryItem | null;
  abilities: PricingAbilities;
  onClose: () => void;
}) {
  return (
    <MasterPanel
      open={item !== null}
      title='Prices of this product'
      description='Every price it had, newest first.'
      onClose={onClose}
    >
      {item && (
        <ProductHistory
          key={item.kind === 'store' ? `${item.packSizeId} ${item.store.id}` : item.listingId}
          item={item}
          abilities={abilities}
          onClose={onClose}
        />
      )}
    </MasterPanel>
  );
}

function ProductHistory({
  item,
  abilities,
  onClose
}: {
  item: HistoryItem;
  abilities: PricingAbilities;
  onClose: () => void;
}) {
  const [cursor, setCursor] = useState<string>();
  const [newest, setNewest] = useState<number | null>(null);
  const history = usePriceHistory({
    ...(item.kind === 'store'
      ? { of: 'stores', storeId: item.store.id, packSizeId: item.packSizeId }
      : { of: 'vendors', listingId: item.listingId }),
    from: BEGINNING,
    cursor
  });
  const { data } = history;
  const changes = data?.data ?? [];
  const first = changes[0];
  // The price of now stands on the first page only.
  if (!cursor && first && first.new_price_paise !== newest) setNewest(first.new_price_paise);
  const lowest = data?.meta.lowest_30_days_paise ?? null;

  if (history.isError && !data) {
    return (
      <LoadError what='these prices' error={history.error} onRetry={() => void history.refetch()} />
    );
  }
  if (!data) return <FormSkeleton label='Loading prices' fields={4} />;
  return (
    <div className='flex flex-1 flex-col gap-5'>
      {first ? (
        <>
          <div className='flex flex-col text-sm'>
            <strong className='text-base break-words'>{first.product ?? 'Deleted product'}</strong>
            <span className='text-muted-foreground'>
              {item.kind === 'store'
                ? storeName(item.store)
                : first.vendor && `${first.vendor.name}, ${first.vendor.number}`}
            </span>
          </div>
          <dl className='flex flex-wrap gap-x-8 gap-y-3'>
            <Big term='Latest price' paise={newest} />
            <Big term='Lowest in the last 30 days' paise={lowest} />
          </dl>
          <AuthBanner tone='info'>
            From 1 January 2027 a price cut shown to customers must also show the lowest price of
            the 30 days before it.
          </AuthBanner>
          <ol aria-label='Prices' className='flex flex-col divide-y'>
            {changes.map((change) => (
              <li key={change.id} className='flex flex-col gap-1 py-3 text-sm first:pt-0'>
                <PriceMove change={change} />
                <span>
                  {SOURCE_LABELS[change.source]}, {changedBy(change)}
                </span>
                {change.note && <span className='break-words'>“{change.note}”</span>}
                <span className='text-muted-foreground text-xs'>
                  {formatWhen(change.changed_at)}, MRP {formatPaise(change.mrp_paise)}
                </span>
              </li>
            ))}
          </ol>
          <CursorButtons meta={data.meta} onMove={setCursor} />
        </>
      ) : (
        <p className='text-sm'>This product never had a price here.</p>
      )}
      <div className='bg-popover sticky bottom-0 mt-auto flex flex-col gap-3 border-t py-4 sm:flex-row'>
        {item.kind === 'store' && abilities.canSetPrices && abilities.canViewPrices && (
          <Link
            href={pricesHref({ store: item.store.code, set: item.packSizeId })}
            className={cn(buttonVariants({ variant: 'outline' }))}
          >
            Set price
          </Link>
        )}
        <Button type='button' variant='outline' onClick={onClose}>
          Close
        </Button>
      </div>
    </div>
  );
}

const Big = ({ term, paise }: { term: string; paise: number | null }) => (
  <div className='flex flex-col-reverse'>
    <dt className='text-muted-foreground text-sm'>{term}</dt>
    <dd className='text-2xl font-semibold tabular-nums'>
      {paise === null ? 'None' : formatPaise(paise)}
    </dd>
  </div>
);
