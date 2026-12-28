import type { CountLine, StockCount } from '../../types';

/** Lines that are counted again. Null = its numbers are not on this page. */
export type Marks = ReadonlyMap<string, CountLine | null>;

/** Lines that can't be approved now are counted again, whether somebody ticked them or not. */
export function allMarks(ticked: Marks, lines: CountLine[]): Marks {
  const marks = new Map(ticked);
  for (const line of lines) if (line.is_blocked) marks.set(line.id, line);
  return marks;
}

export interface WhatChanges {
  products: number;
  /** Null when an amount is not known for a line that is left out. */
  short: { pieces: number; paise: number } | null;
  extra: { pieces: number; paise: number } | null;
}

/** The totals of the count without the lines that are counted again. */
export function whatChanges(
  differences: NonNullable<StockCount['differences']>,
  marks: Marks
): WhatChanges {
  const products = differences.products - marks.size;
  const short = { pieces: differences.missing_pieces, paise: differences.missing_paise };
  const extra = { pieces: differences.extra_pieces, paise: differences.extra_paise };
  for (const line of marks.values()) {
    if (!line) return { products, short: null, extra: null };
    const { difference: pieces, difference_paise: paise } = line;
    const side = (pieces ?? 0) < 0 ? short : extra;
    side.pieces -= Math.abs(pieces ?? 0);
    side.paise -= Math.abs(paise ?? 0);
  }
  return { products, short, extra };
}

/** The lines of a 409 COUNT_LINES_BLOCKED: an order reserved the pieces while the review was open. */
export function blockedLines(
  details: Readonly<Record<string, unknown>>
): { id: string; text: string }[] {
  const { lines } = details;
  if (!Array.isArray(lines)) return [];
  return lines.flatMap((one: Record<string, unknown>) =>
    typeof one?.line_id === 'string'
      ? [
          {
            id: one.line_id,
            text: `${typeof one.product === 'string' ? one.product : 'Deleted product'}: ${Number(one.counted)} on the shelf, ${Number(one.reserved)} in open orders.`
          }
        ]
      : []
  );
}
