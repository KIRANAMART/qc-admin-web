import { formatPaise } from '@/features/products/lib/money';
import { packSizeName } from '@/features/pricing/shared/lib/pack-size';
import type { StockPackSize } from '../../types';

/** A pack size can be gone from the catalog while its stock history stays. */
export const stockName = (packSize: StockPackSize | null) =>
  packSize ? packSizeName(packSize) : 'Deleted product';

/** 3 -> "+3", -3 -> "−3", with a real minus sign. */
export const signed = (n: number) => {
  const text = Math.abs(n).toLocaleString('en-IN');
  return n > 0 ? `+${text}` : n < 0 ? `−${text}` : text;
};

/** 24600 -> "+₹246.00". */
export const signedPaise = (paise: number) =>
  `${paise > 0 ? '+' : paise < 0 ? '−' : ''}${formatPaise(Math.abs(paise))}`;
