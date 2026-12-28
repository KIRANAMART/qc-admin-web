import type { ReactNode } from 'react';
import { PackSizePicture } from '@/features/pricing/shared/components/pack-size-cell';
import type { StockPackSize } from '../../types';
import { stockName } from '../lib/text';

/** Which product a panel is about. */
export function StockHead({
  packSize,
  place,
  children
}: {
  packSize: StockPackSize | null;
  /** "Indiranagar, BLR-01". */
  place: string;
  children?: ReactNode;
}) {
  return (
    <div className='flex items-center gap-3'>
      {packSize && <PackSizePicture packSize={packSize} className='size-14' />}
      <div className='flex min-w-0 flex-col gap-0.5 text-sm'>
        <strong className='break-words'>{stockName(packSize)}</strong>
        <span className='text-muted-foreground'>{place}</span>
        {children}
      </div>
    </div>
  );
}
