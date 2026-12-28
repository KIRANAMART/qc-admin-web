import { readRupees } from '@/features/pricing/shared/schemas/rupees';
import { readPieces } from '../../shared/schemas/pieces';
import type { FactsById } from './line-facts';

/** GST in whole paise, rounded once per line, half up. The same sum as in the backend. */
export const gstOf = (goodsPaise: number, gstRate: number) =>
  Math.floor((goodsPaise * Math.round(gstRate * 100) + 5000) / 10_000);

export const withGst = (paise: number, gstRate: number) => paise + gstOf(paise, gstRate);

export interface LineInput {
  /** Id of the pack size. */
  id: string;
  pieces: string;
  price: string;
}

export interface OrderSum {
  products: number;
  pieces: number;
  goods: number;
  gst: number;
  total: number;
}

/** Pieces and money of one line; null while something is missing or wrong. */
export function lineSum({ pieces, price }: Pick<LineInput, 'pieces' | 'price'>, gstRate: number) {
  const [count, paise] = [readPieces(pieces), readRupees(price)];
  if (!count || paise === null) return null;
  const goods = count * paise;
  return { pieces: count, goods, gst: gstOf(goods, gstRate) };
}

/** What the order comes to. A preview: the backend works it out again when it is saved. */
export function orderSum(lines: LineInput[], facts: FactsById): OrderSum {
  const sum: OrderSum = { products: lines.length, pieces: 0, goods: 0, gst: 0, total: 0 };
  for (const line of lines) {
    const one = lineSum(line, facts.get(line.id)?.gstRate ?? 0);
    sum.pieces += readPieces(line.pieces) ?? 0;
    sum.goods += one?.goods ?? 0;
    sum.gst += one?.gst ?? 0;
  }
  return { ...sum, total: sum.goods + sum.gst };
}
