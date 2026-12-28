'use client';

import Link from 'next/link';
import { Button } from '@kiranamart/ui-web';
import { formatWhen } from '@/features/audit-log/lib/format';
import { FormSkeleton } from '@/features/catalog-masters/shared/components/form-skeleton';
import { MasterPanel } from '@/features/catalog-masters/shared/components/master-panel';
import { PanelProblem } from '@/features/catalog-masters/shared/components/panel-problem';
import { storeName } from '@/features/pricing/shared/lib/pack-size';
import { StockHead } from '../../shared/components/stock-head';
import { StockNumbers } from '../../shared/components/stock-numbers';
import { adjustmentsHref, orderHref } from '../../shared/lib/paths';
import type { InventoryAbilities, ReservedPieces } from '../../types';
import { useReservedPieces } from '../api/use-reserved-pieces';
import { useStockItem } from '../api/use-stock-item';

interface Props {
  /** Id of the stock item; null while the panel is closed. */
  id: string | null;
  abilities: InventoryAbilities;
  onClose: () => void;
}

const WHY: Record<string, string> = {
  order: 'Confirmed',
  payment: 'Waiting for payment',
  adjustment: 'Adjustment that waits for approval',
  expired_batch: 'Batch past its last day to sell'
};

/** INV-W1.1 "Orders holding this product": why the reserved pieces are not for sale. */
export function ReservedPanel({ id, abilities, onClose }: Props) {
  return (
    <MasterPanel
      open={id !== null}
      title='Orders holding this product'
      description='Reserved pieces are still on the shelf. They leave the stock when the order is packed.'
      onClose={onClose}
    >
      {id && <Loaded key={id} id={id} abilities={abilities} onClose={onClose} />}
    </MasterPanel>
  );
}

function Loaded({ id, abilities, onClose }: Props & { id: string }) {
  const item = useStockItem(id);
  const reserved = useReservedPieces(id);
  const error = item.error ?? reserved.error;
  if (error) {
    return (
      <PanelProblem
        what='product'
        error={error}
        onRetry={() => void Promise.all([item.refetch(), reserved.refetch()])}
        onClose={onClose}
      />
    );
  }
  if (!item.data || !reserved.data) return <FormSkeleton label='Loading orders' fields={3} />;
  const { stock_item: stock } = item.data;
  return (
    <div className='flex flex-1 flex-col gap-5 text-sm'>
      <StockHead packSize={stock.pack_size} place={storeName(stock.store)}>
        <StockNumbers stock={stock} />
      </StockHead>
      {reserved.data.length === 0 ? (
        <p>Nothing is reserved at the moment.</p>
      ) : (
        <ul aria-label='Reserved pieces' className='divide-y border-y'>
          {reserved.data.map((one) => (
            <li key={`${one.kind} ${one.id}`} className='flex justify-between gap-3 py-2.5'>
              <span className='flex min-w-0 flex-col gap-0.5'>
                <Holder one={one} abilities={abilities} />
                <span className='text-muted-foreground text-xs'>
                  {WHY[one.kind] ?? 'Reserved'}, since {formatWhen(one.since)}
                </span>
              </span>
              <strong className='tabular-nums'>{one.pieces.toLocaleString('en-IN')}</strong>
            </li>
          ))}
        </ul>
      )}
      <div className='mt-auto border-t py-4'>
        <Button type='button' variant='outline' onClick={onClose}>
          Close
        </Button>
      </div>
    </div>
  );
}

function Holder({ one, abilities }: { one: ReservedPieces; abilities: InventoryAbilities }) {
  const href =
    (one.kind === 'order' || one.kind === 'payment') && abilities.canOpenOrders
      ? orderHref(one.id)
      : one.kind === 'adjustment' && abilities.canViewAdjustments
        ? adjustmentsHref({ id: one.id })
        : null;
  const text =
    one.kind === 'expired_batch' ? `Batch ${one.number || 'without a number'}` : one.number;
  return href ? (
    <Link href={href} className='font-medium break-all underline underline-offset-4'>
      {text}
    </Link>
  ) : (
    <span className='font-medium break-all'>{text}</span>
  );
}
