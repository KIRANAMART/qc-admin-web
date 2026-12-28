import { formatDate } from '@/features/vendor-applications/lib/dates';
import type { CountGoodsBody, GoodsReceiptLine } from '../../types';
import { REFUSE_LABELS } from './refuse-reasons';

/** A line with numbers that only this device has. */
export const withUnsent = (line: GoodsReceiptLine, body: CountGoodsBody): GoodsReceiptLine => ({
  ...line,
  came: body.came ?? null,
  refused: body.refused ?? 0,
  refuse_reason: body.refuse_reason ?? null,
  batches: (body.batches ?? []).map((batch) => ({
    pieces: batch.pieces,
    batch_number: batch.batch_number ?? null,
    expires_on: batch.expires_on ?? null,
    sell_until: null,
    mrp_paise: batch.mrp_paise ?? null,
    mrp_is_higher: false
  }))
});

type Counted = Pick<GoodsReceiptLine, 'came' | 'refused' | 'expected'>;

export const keptOf = ({ came, refused }: Pick<Counted, 'came' | 'refused'>) =>
  (came ?? 0) - refused;

/** Still to come after this delivery; refused pieces are open like missing ones. */
export const openOf = (line: Counted) => Math.max(0, line.expected - keptOf(line));

export type LineCheck = 'not_counted' | 'short' | 'refused' | 'extra' | 'ok';

export function checkOf(line: Counted): LineCheck {
  if (line.came === null) return 'not_counted';
  if (line.refused > 0) return 'refused';
  if (line.came < line.expected) return 'short';
  return line.came > line.expected ? 'extra' : 'ok';
}

/** "18 into stock, 2 refused (damaged). PN-2212, best before 18 Jan 2027". */
export function lineText(line: GoodsReceiptLine): string {
  if (line.came === null) return 'Not counted yet';
  const kept = keptOf(line);
  const missing = Math.max(0, line.expected - line.came);
  const pieces = [
    line.refused > 0 && `${kept} into stock`,
    line.refused > 0 &&
      `${line.refused} refused${line.refuse_reason ? ` (${REFUSE_LABELS[line.refuse_reason].toLowerCase()})` : ''}`,
    missing > 0 && `${missing} missing`,
    line.came > line.expected && `${line.came - line.expected} more than ordered`
  ].filter(Boolean);
  const batches = line.batches
    .map((batch) =>
      [
        line.batches.length > 1 && `${batch.pieces} of`,
        batch.batch_number ?? 'no batch number',
        batch.expires_on && `best before ${formatDate(batch.expires_on)}`
      ]
        .filter(Boolean)
        .join(' ')
        .replace(' best', ', best')
    )
    .join('; ');
  return [pieces.join(', '), batches].filter(Boolean).join('. ');
}
