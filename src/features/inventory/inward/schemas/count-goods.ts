import { z } from 'zod';
import { todayInIst } from '@/features/audit-log/lib/url-state';
import { readRupees } from '@/features/pricing/shared/schemas/rupees';
import { toRupees } from '@/features/products/lib/money';
import { formatDay } from '@/features/vendor-applications/lib/dates';
import { MAX_PIECES, readPieces } from '../../shared/schemas/pieces';
import { moveDay, sellUntil } from '../../shared/lib/sell-until';
import { REFUSE_REASONS } from '../lib/refuse-reasons';
import type { CountGoodsBody, GoodsReceiptLine, RefuseReason } from '../../types';

export const MAX_BATCHES = 10;
export const BATCH_NUMBER_MAX = 40;
/** A date this much later than the shelf life allows is a typing mistake (backend). */
const SLACK_DAYS = 31;
const MAX_DAYS_AHEAD = 3650;

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export interface BatchInput {
  /** Only asked when there are two batches or more. */
  pieces: string;
  batchNumber: string;
  expiresOn: string;
  mrp: string;
}

export interface CountGoodsInput {
  came: string;
  /** "too_many": opened by itself, because more came than can be kept. */
  refuses: 'no' | 'yes' | 'too_many';
  refused: string;
  reason: RefuseReason | '';
  /** What happens with a few pieces too many. */
  extra: 'send_back' | 'keep';
  batches: BatchInput[];
}

/** What the rules need to know about the product. */
export type CountedLine = Pick<
  GoodsReceiptLine,
  'expected' | 'may_keep' | 'mrp_paise' | 'needs_batch_number' | 'needs_date' | 'shelf_life_days'
>;

export const emptyBatch = ({ mrp_paise: mrp }: Pick<CountedLine, 'mrp_paise'>): BatchInput => ({
  pieces: '',
  batchNumber: '',
  expiresOn: '',
  mrp: mrp === null ? '' : toRupees(mrp)
});

/** The ordered number is filled in. Date and batch are always typed from the pack. */
export function countToInput(line: GoodsReceiptLine): CountGoodsInput {
  const { came, refused, refuse_reason: reason, batches, expected } = line;
  return {
    came: String(came ?? expected),
    refuses: refused > 0 ? 'yes' : 'no',
    refused: refused > 0 ? String(refused) : '',
    reason: reason ?? '',
    extra: came !== null && came - refused > expected ? 'keep' : 'send_back',
    batches:
      batches.length === 0
        ? [emptyBatch(line)]
        : batches.map((batch) => ({
            pieces: String(batch.pieces),
            batchNumber: batch.batch_number ?? '',
            expiresOn: batch.expires_on ?? '',
            mrp: batch.mrp_paise === null ? '' : toRupees(batch.mrp_paise)
          }))
  };
}

/** Pieces that come, go back and stay. Null = a number is missing or wrong. */
export function piecesOf(
  input: Pick<CountGoodsInput, 'came' | 'refuses' | 'refused' | 'extra'>,
  { expected }: Pick<CountedLine, 'expected'>
) {
  const came = readPieces(input.came);
  if (came === null) return null;
  const extra = Math.max(0, came - expected);
  const refused =
    input.refuses !== 'no' ? readPieces(input.refused) : input.extra === 'send_back' ? extra : 0;
  if (refused === null || refused > came) return null;
  return { came, refused, kept: came - refused };
}

/** Why pieces with this date can't be sold; null = they can. */
export function dateProblem(
  expiresOn: string,
  { shelf_life_days: life }: Pick<CountedLine, 'shelf_life_days'>,
  today = todayInIst()
): { kind: 'over' | 'too_close' | 'typo'; field: string; lastDay: string } | null {
  if (!DATE.test(expiresOn)) return null;
  const lastDay = sellUntil(expiresOn, life);
  if (expiresOn < today) return { kind: 'over', field: 'This day is over', lastDay };
  if (lastDay < today) return { kind: 'too_close', field: "Too close, can't be sold", lastDay };
  const latest = moveDay(today, life === null ? MAX_DAYS_AHEAD : life + SLACK_DAYS);
  return expiresOn > latest
    ? { kind: 'typo', field: 'Too far away for this product. Check the year', lastDay }
    : null;
}

/** Fewer days than half of the shelf life are left. Allowed, but worth a second look. */
export function littleTimeLeft(
  expiresOn: string,
  { shelf_life_days: life }: Pick<CountedLine, 'shelf_life_days'>,
  today = todayInIst()
): string | null {
  if (
    life === null ||
    !DATE.test(expiresOn) ||
    dateProblem(expiresOn, { shelf_life_days: life }, today)
  ) {
    return null;
  }
  return expiresOn < moveDay(today, Math.ceil(life / 2))
    ? formatDay(sellUntil(expiresOn, life))
    : null;
}

const NUMBER_PROBLEM = 'Type a whole number. 0 if nothing came.';

/** The rules of KAN-497 for one product of a delivery. The backend checks the same again. */
export const countGoodsSchema = (line: CountedLine) =>
  z
    .object({
      came: z.string(),
      refuses: z.enum(['no', 'yes', 'too_many']),
      refused: z.string(),
      reason: z.enum(['', ...REFUSE_REASONS]),
      extra: z.enum(['send_back', 'keep']),
      batches: z.array(
        z.object({
          pieces: z.string(),
          batchNumber: z.string().max(BATCH_NUMBER_MAX),
          expiresOn: z.string(),
          mrp: z.string()
        })
      )
    })
    .superRefine((input, ctx) => {
      const add = (path: (string | number)[], message: string) =>
        ctx.addIssue({ code: 'custom', path, message });
      const came = readPieces(input.came);
      if (came === null) add(['came'], NUMBER_PROBLEM);

      if (input.refuses !== 'no') {
        const refused = readPieces(input.refused);
        if (!refused)
          add(['refused'], `Whole number from 1 to ${MAX_PIECES.toLocaleString('en-IN')}`);
        else if (came !== null && refused > came) add(['refused'], `Only ${came} came`);
        if (input.reason === '') add(['reason'], 'Choose why');
      }

      const pieces = piecesOf(input, line);
      if (pieces && pieces.kept > line.may_keep) {
        const back = pieces.came - line.may_keep;
        add(
          [input.refuses === 'no' ? 'came' : 'refused'],
          `At most ${line.may_keep} can be kept. Refuse ${back} or more`
        );
      }
      // Nothing goes into the stock, so there is no batch to describe.
      if (pieces?.kept === 0) return;

      const seen = new Set<string>();
      input.batches.forEach((batch, i) => {
        const at = (field: keyof BatchInput) => ['batches', i, field];
        if (input.batches.length > 1 && !readPieces(batch.pieces)) {
          add(at('pieces'), 'Type how many pieces');
        }
        if (line.needs_batch_number && batch.batchNumber.trim() === '') {
          add(at('batchNumber'), 'Medicines need the number on the pack');
        }
        if (batch.expiresOn === '') {
          if (line.needs_date) add(at('expiresOn'), 'Type the date on the pack');
        } else {
          const problem = dateProblem(batch.expiresOn, line);
          if (problem) add(at('expiresOn'), problem.field);
        }
        if (batch.mrp.trim() !== '' && !readRupees(batch.mrp)) {
          add(at('mrp'), 'Type an amount such as 28.00');
        }
        const same = [
          batch.batchNumber.trim().toLowerCase(),
          batch.expiresOn,
          readRupees(batch.mrp)
        ].join('|');
        if (seen.has(same)) add(at('pieces'), 'This batch is here twice. Add the pieces up');
        seen.add(same);
      });

      if (pieces && input.batches.length > 1) {
        const all = input.batches.map((batch) => readPieces(batch.pieces) ?? 0);
        const sum = all.reduce((total, one) => total + one, 0);
        if (all.every((one) => one > 0) && sum !== pieces.kept) {
          add(['batches', input.batches.length - 1, 'pieces'], sumProblem(sum, pieces));
        }
      }
    });

function sumProblem(sum: number, { kept, refused }: { kept: number; refused: number }) {
  const wanted = `${kept} ${refused > 0 ? 'go into the stock' : 'came'}`;
  return sum < kept
    ? `Together ${sum}, but ${wanted}. Which batch are the other ${kept - sum}?`
    : `Together ${sum}, but only ${wanted}`;
}

/** Only for values the schema let through. */
export function toCountBody(input: CountGoodsInput, line: CountedLine): CountGoodsBody {
  const { came, refused, kept } = piecesOf(input, line)!;
  return {
    came,
    refused,
    refuse_reason:
      refused === 0
        ? null
        : input.refuses === 'no'
          ? 'not_ordered'
          : (input.reason as RefuseReason),
    batches:
      kept === 0
        ? []
        : input.batches.map((batch) => ({
            pieces: input.batches.length === 1 ? kept : readPieces(batch.pieces)!,
            batch_number: batch.batchNumber.trim() || null,
            expires_on: batch.expiresOn || null,
            mrp_paise: readRupees(batch.mrp)
          }))
  };
}

const FIELDS: Record<string, keyof BatchInput> = {
  pieces: 'pieces',
  batch_number: 'batchNumber',
  expires_on: 'expiresOn',
  mrp_paise: 'mrp'
};

/** "batches.0.expires_on" of the backend -> the field of the form it belongs to. */
export function countField(name: string) {
  const [first, index, field] = name.split('.');
  if (first === 'batches') {
    const known = field && FIELDS[field];
    return known ? (`batches[${Number(index)}].${known}` as const) : 'came';
  }
  return first === 'refused' ? 'refused' : first === 'refuse_reason' ? 'reason' : 'came';
}
