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
import { pricesHref } from '@/features/pricing/shared/lib/paths';
import { ledgerHref } from '../../shared/lib/paths';
import { stockName } from '../../shared/lib/text';
import type { BuyingAbilities, StockBatch } from '../../types';
import { batchName } from '../lib/batch-text';

/** Panels of this page that work on one batch. */
export interface BatchActions {
  onTakeOff: (batch: StockBatch) => void;
  onCorrect: (batch: StockBatch) => void;
  onPicking: (batch: StockBatch) => void;
}

export function BatchRowMenu({
  batch,
  abilities,
  actions
}: {
  batch: StockBatch;
  abilities: BuyingAbilities;
  actions: BatchActions;
}) {
  const router = useRouter();
  const { stock_item: item } = batch;
  const store = item.store.code;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant='outline'
            size='icon'
            aria-label={`Actions for ${stockName(item.pack_size)}, ${batchName(batch)}`}
          />
        }
      >
        <Icons.moreHorizontal className='size-4' aria-hidden='true' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-56'>
        {abilities.canTakeOff && (
          <DropdownMenuItem onClick={() => actions.onTakeOff(batch)}>
            Take off the shelf
          </DropdownMenuItem>
        )}
        {abilities.canSetPrices && item.pack_size && (
          <DropdownMenuItem
            onClick={() => router.push(pricesHref({ store, set: item.pack_size!.id }))}
          >
            Lower the price
          </DropdownMenuItem>
        )}
        {abilities.canCorrectBatches && (
          <DropdownMenuItem onClick={() => actions.onCorrect(batch)}>
            Correct batch or date
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => actions.onPicking(batch)}>
          Which batch first?
        </DropdownMenuItem>
        {abilities.canViewMovements && (
          <DropdownMenuItem onClick={() => router.push(ledgerHref({ store, product: item.id }))}>
            See movements
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
