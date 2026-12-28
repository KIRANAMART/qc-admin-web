import { formatPaise } from '@/features/products/lib/money';
import type { PriceChange } from '../../types';
import { moveOf } from '../lib/change-text';

/** Old price, new price and the difference. */
export function PriceMove({ change }: { change: PriceChange }) {
  const { old_price_paise: old, new_price_paise: next } = change;
  const move = moveOf(change);
  return (
    <span className='flex flex-col'>
      <span className='tabular-nums'>
        {old === null ? (
          'First price '
        ) : (
          <>
            {formatPaise(old)} <span aria-hidden='true'>→</span>
            <span className='sr-only'>to</span>{' '}
          </>
        )}
        <strong>{formatPaise(next)}</strong>
      </span>
      {move && <span className='text-muted-foreground text-xs'>{move}</span>}
    </span>
  );
}
