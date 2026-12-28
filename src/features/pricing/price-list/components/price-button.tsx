'use client';

import Link from 'next/link';
import { Button, PriceTag } from '@kiranamart/ui-web';
import { packSizeName } from '../../shared/lib/pack-size';
import { priceHistoryHref } from '../../shared/lib/paths';
import type { PriceListItem, PricingAbilities } from '../../types';

/** The price in a row: a click sets a new one, or shows the history to who may only look. */
export function PriceButton({
  item,
  abilities,
  onSet
}: {
  item: PriceListItem;
  abilities: Pick<PricingAbilities, 'canSetPrices' | 'canViewHistory'>;
  onSet: () => void;
}) {
  const { pack_size: size, price_paise: price, store } = item;
  const name = packSizeName(size);
  const shown = price === null ? null : <PriceTag amount={price} size='sm' />;
  if (abilities.canSetPrices) {
    return (
      <Button
        type='button'
        variant='link'
        className='h-auto p-0'
        aria-label={shown ? `Change the price of ${name}` : `Set the price of ${name}`}
        onClick={onSet}
      >
        {shown ?? 'Set price'}
      </Button>
    );
  }
  if (!shown) return <span className='text-muted-foreground'>Not set</span>;
  return abilities.canViewHistory ? (
    <Link
      href={priceHistoryHref(size.id, store.code)}
      aria-label={`Price history of ${name}`}
      className='hover:underline'
    >
      {shown}
    </Link>
  ) : (
    shown
  );
}
