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
import { ledgerHref } from '../../shared/lib/paths';
import { stockName } from '../../shared/lib/text';
import type { InventoryAbilities, StockItem } from '../../types';

export interface StockActions {
  onAdjust: (item: StockItem) => void;
  onSetLevel: (item: StockItem) => void;
  onShowReserved: (item: StockItem) => void;
  onStopKeeping: (item: StockItem) => void;
}

/** What can be done with one product of the store. */
export function StockRowMenu({
  item,
  abilities,
  actions
}: {
  item: StockItem;
  abilities: InventoryAbilities;
  actions: StockActions;
}) {
  const router = useRouter();
  const stillThere = item.on_hand > 0;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant='outline'
            size='icon'
            aria-label={`Actions for ${stockName(item.pack_size)}`}
          />
        }
      >
        <Icons.moreHorizontal className='size-4' aria-hidden='true' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-56'>
        {abilities.canAdjust && (
          <DropdownMenuItem onClick={() => actions.onAdjust(item)}>Adjust stock</DropdownMenuItem>
        )}
        {abilities.canEditStock && (
          <DropdownMenuItem onClick={() => actions.onSetLevel(item)}>
            Set reorder level
          </DropdownMenuItem>
        )}
        {abilities.canViewMovements && (
          <DropdownMenuItem
            onClick={() => router.push(ledgerHref({ store: item.store.code, product: item.id }))}
          >
            See movements
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => actions.onShowReserved(item)}>
          Orders holding it
        </DropdownMenuItem>
        {abilities.canEditStock && (
          <DropdownMenuItem
            disabled={stillThere}
            onClick={() => actions.onStopKeeping(item)}
            className='flex-col items-start gap-0'
          >
            Stop keeping it here
            {stillThere && <span className='text-xs'>Only when nothing is on hand</span>}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Somebody who may only look gets no menu: the links in the row are enough. */
export const hasRowMenu = ({ canAdjust, canEditStock }: InventoryAbilities) =>
  canAdjust || canEditStock;
