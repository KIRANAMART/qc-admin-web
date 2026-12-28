import type { StockItem } from '../../types';

/** "46 on hand · 4 reserved · 42 available". */
export const StockNumbers = ({
  stock: { on_hand: onHand, reserved, available }
}: {
  stock: Pick<StockItem, 'on_hand' | 'reserved' | 'available'>;
}) => (
  <span className='tabular-nums'>
    {onHand.toLocaleString('en-IN')} on hand · {reserved.toLocaleString('en-IN')} reserved ·{' '}
    <strong>{available.toLocaleString('en-IN')} available</strong>
  </span>
);
