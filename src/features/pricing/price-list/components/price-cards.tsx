'use client';

import { Checkbox } from '@kiranamart/ui-web';
import { SkeletonCards } from '@/features/catalog-masters/shared/components/list-skeletons';
import { formatPaise } from '@/features/products/lib/money';
import { PackSizeCell } from '../../shared/components/pack-size-cell';
import { mrpWord, packSizeName } from '../../shared/lib/pack-size';
import { setBy } from '../lib/price-text';
import { PriceButton } from './price-button';
import { PriceRowMenu } from './price-row-menu';
import { BelowCost, offLine, type PriceRowsProps } from './prices-table';
import { SetByBadge } from './set-by-badge';

/** The same rows on a phone. */
export function PriceCards({ items, loading, abilities, picked, onPick, actions }: PriceRowsProps) {
  if (loading) return <SkeletonCards label='Loading prices' />;
  return (
    <ul aria-label='Prices' className='flex flex-col gap-2'>
      {items.map((item) => {
        const { pack_size: size } = item;
        const off = offLine(item);
        const { hint } = setBy(item);
        return (
          <li key={size.id} className='flex items-start gap-3 rounded-lg border p-3 text-sm'>
            {abilities.canSetPrices && (
              <Checkbox
                className='mt-3'
                aria-label={`Select ${packSizeName(size)}`}
                checked={picked.has(size.id)}
                onCheckedChange={(checked) => onPick([size.id], checked === true)}
              />
            )}
            <div className='flex min-w-0 flex-1 flex-col gap-1.5'>
              <PackSizeCell packSize={size} />
              <div className='flex flex-wrap items-baseline gap-x-2'>
                <PriceButton item={item} abilities={abilities} onSet={() => actions.onSet(item)} />
                <span className='text-muted-foreground text-xs'>
                  {[
                    size.mrp_paise === null
                      ? 'No MRP yet'
                      : `${mrpWord(size)} ${formatPaise(size.mrp_paise)}`,
                    off
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </div>
              <div className='flex flex-wrap items-center gap-2'>
                <SetByBadge price={item} />
                <span className='text-muted-foreground text-xs'>{hint}</span>
              </div>
              {item.old_mrp_paise !== null && (
                <span className='text-muted-foreground text-xs'>
                  Old packs {formatPaise(item.old_mrp_paise)}
                </span>
              )}
              {item.cost_paise !== null && (
                <span className='text-muted-foreground text-xs'>
                  Buying cost {formatPaise(item.cost_paise)} {item.below_cost && <BelowCost />}
                </span>
              )}
            </div>
            {abilities.canSetPrices && (
              <PriceRowMenu item={item} abilities={abilities} actions={actions} />
            )}
          </li>
        );
      })}
    </ul>
  );
}
