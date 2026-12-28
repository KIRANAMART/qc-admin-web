'use client';

import { useRouter } from 'next/navigation';
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import { productHref } from '@/features/products/lib/paths';
import { packSizeName } from '../../shared/lib/pack-size';
import { priceHistoryHref } from '../../shared/lib/paths';
import type { PriceListItem, PricingAbilities } from '../../types';

export interface PriceActions {
  onSet: (item: PriceListItem) => void;
  onBackToRule: (items: PriceListItem[]) => void;
  onCopy: (items: PriceListItem[]) => void;
  onNewPacksOnly: (item: PriceListItem) => void;
}

/** What can be done with one price. */
export function PriceRowMenu({
  item,
  abilities,
  actions
}: {
  item: PriceListItem;
  abilities: PricingAbilities;
  actions: PriceActions;
}) {
  const router = useRouter();
  const { pack_size: size, price_paise: price, set_by: by, by_rule: rule, store } = item;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant='outline' size='icon' aria-label={`Actions for ${packSizeName(size)}`} />
        }
      >
        <Icons.moreHorizontal className='size-4' aria-hidden='true' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-56'>
        <DropdownMenuItem onClick={() => actions.onSet(item)}>Set price</DropdownMenuItem>
        {by === 'hand' && (
          <DropdownMenuItem
            disabled={!rule}
            onClick={() => actions.onBackToRule([item])}
            className='flex-col items-start gap-0'
          >
            Back to the rule
            {!rule && <span className='text-xs'>No rule fits this product</span>}
          </DropdownMenuItem>
        )}
        {price !== null && by !== 'brand' && (
          <DropdownMenuItem onClick={() => actions.onCopy([item])}>
            Copy to other stores
          </DropdownMenuItem>
        )}
        {item.old_mrp_paise !== null && (
          <DropdownMenuItem onClick={() => actions.onNewPacksOnly(item)}>
            Only new packs left
          </DropdownMenuItem>
        )}
        {abilities.canViewHistory && (
          <DropdownMenuItem onClick={() => router.push(priceHistoryHref(size.id, store.code))}>
            Price history
          </DropdownMenuItem>
        )}
        {abilities.canViewProducts && (
          <DropdownMenuItem onClick={() => router.push(productHref(size.product.number))}>
            Open product
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
