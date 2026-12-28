import { z } from 'zod';
import { MAX_PIECES, readPieces } from '../../shared/schemas/pieces';
import type { CreateAdjustmentBody, StockBatch, StockItemDetail } from '../../types';
import { REASONS } from '../lib/reasons';

export const NOTE_MAX = 200;

/** What one can take out depends on the numbers of now and on the batch. */
export interface AdjustContext {
  stock: Pick<StockItemDetail['stock_item'], 'id' | 'on_hand' | 'reserved' | 'available'>;
  batches: StockBatch[];
}

export interface AdjustInput {
  reason: (typeof REASONS)[number] | '';
  /** Only a correction goes both ways. */
  direction: 'take_out' | 'add';
  pieces: string;
  /** Id of a batch, empty = the one that ends first. */
  batch: string;
  note: string;
}

export const emptyAdjustment: AdjustInput = {
  reason: '',
  direction: 'take_out',
  pieces: '',
  batch: '',
  note: ''
};

export const adds = ({ reason, direction }: Pick<AdjustInput, 'reason' | 'direction'>) =>
  reason === 'found' || (reason === 'correction' && direction === 'add');

const batchOf = (input: AdjustInput, { batches }: AdjustContext) =>
  adds(input) ? undefined : batches.find(({ id }) => id === input.batch);

/** Pieces of a batch past its last day are off sale already, so they can go too. */
export const mostToTakeOut = (input: AdjustInput, context: AdjustContext) => {
  const batch = batchOf(input, context);
  return batch
    ? Math.min(batch.pieces, context.stock.available + batch.blocked)
    : context.stock.available;
};

export const adjustSchema = (context: AdjustContext) =>
  z
    .object({
      reason: z.enum(REASONS, 'Choose a reason'),
      direction: z.enum(['take_out', 'add']),
      pieces: z.string(),
      batch: z.string(),
      note: z.string().trim().max(NOTE_MAX)
    })
    .superRefine((input, ctx) => {
      const pieces = readPieces(input.pieces);
      const most = mostToTakeOut(input, context);
      if (!pieces) {
        ctx.addIssue({
          code: 'custom',
          path: ['pieces'],
          message: `Enter a whole number from 1${adds(input) ? ` to ${MAX_PIECES.toLocaleString('en-IN')}` : ''}`
        });
      } else if (!adds(input) && pieces > most) {
        ctx.addIssue({ code: 'custom', path: ['pieces'], message: tooMany(most, input, context) });
      }
      const short = input.note.length < 5;
      if (input.reason === 'correction' ? short : short && input.note !== '') {
        ctx.addIssue({
          code: 'custom',
          path: ['note'],
          message:
            input.reason === 'correction'
              ? 'Write what was wrong, at least 5 letters'
              : 'Write at least 5 letters, or leave it empty'
        });
      }
    });

function tooMany(most: number, input: AdjustInput, context: AdjustContext) {
  const only = `Only ${most.toLocaleString('en-IN')} can be taken out.`;
  const batch = batchOf(input, context);
  if (batch && batch.pieces === most) return `${only} This batch has no more.`;
  const { reserved } = context.stock;
  return reserved > 0
    ? `${only} The other ${reserved.toLocaleString('en-IN')} are reserved, for example for open orders.`
    : only;
}

export function toAdjustmentBody(
  input: AdjustInput,
  context: AdjustContext,
  key: string
): CreateAdjustmentBody {
  const reason = input.reason as Exclude<AdjustInput['reason'], ''>;
  return {
    stock_item_id: context.stock.id,
    reason,
    quantity: readPieces(input.pieces)!,
    ...(reason === 'correction' ? { direction: input.direction } : {}),
    batch_id: batchOf(input, context)?.id ?? null,
    note: input.note.trim() || null,
    seen_on_hand: context.stock.on_hand,
    idempotency_key: key
  };
}

/** What the box above the button shows. Null until there are pieces to show. */
export function previewOf(
  input: AdjustInput,
  {
    stock_item: stock,
    piece_value_paise: value,
    approval_above_paise: limit
  }: Pick<StockItemDetail, 'stock_item' | 'piece_value_paise' | 'approval_above_paise'>,
  blocked = 0
) {
  const pieces = readPieces(input.pieces);
  if (!input.reason || !pieces) return null;
  const change = adds(input) ? pieces : -pieces;
  const total = value === null ? null : value * pieces;
  return {
    pieces,
    change,
    onHand: stock.on_hand + change,
    // Pieces that are off sale already don't make fewer available.
    available: stock.available + (change < 0 ? Math.min(0, change + blocked) : change),
    /** Null = nobody knows what a piece is worth, then somebody has to approve it too. */
    valuePaise: total,
    needsApproval: total === null || total > limit
  };
}
