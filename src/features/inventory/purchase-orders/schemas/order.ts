import { z } from 'zod';
import { formatPaise, toRupees } from '@/features/products/lib/money';
import { readRupees } from '@/features/pricing/shared/schemas/rupees';
import { readPieces } from '../../shared/schemas/pieces';
import type { PurchaseOrderDetail, UpdateOrderBody } from '../../types';
import { dayAhead, MAX_DAYS_AHEAD } from '../lib/dates';
import type { FactsById, LineFacts } from '../lib/line-facts';
import { withGst, type LineInput } from '../lib/order-money';

export const NOTE_MAX = 300;
export const MAX_LINES = 200;

export interface OrderInput {
  storeId: string;
  supplierId: string;
  expectedOn: string;
  note: string;
  lines: LineInput[];
}

/** GST and MRP of a line come from `facts`; they change with the supplier. */
export const orderSchema = (facts: FactsById) =>
  z
    .object({
      storeId: z.string().min(1, 'Choose a store'),
      supplierId: z.string().min(1, 'Choose a supplier'),
      expectedOn: z.string(),
      note: z.string().trim().max(NOTE_MAX),
      lines: z
        .array(z.object({ id: z.string(), pieces: z.string(), price: z.string() }))
        .max(MAX_LINES, `At most ${MAX_LINES} products in one order`)
    })
    .superRefine((input, ctx) => {
      const day = dayProblem(input.expectedOn);
      if (day) ctx.addIssue({ code: 'custom', path: ['expectedOn'], message: day });
      input.lines.forEach((line, i) => {
        if (!readPieces(line.pieces)) {
          ctx.addIssue({
            code: 'custom',
            path: ['lines', i, 'pieces'],
            message: 'Whole number from 1 to 9,999'
          });
        }
        const price = priceProblem(line.price, facts.get(line.id));
        if (price) ctx.addIssue({ code: 'custom', path: ['lines', i, 'price'], message: price });
      });
    });

function dayProblem(day: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return 'Choose a date';
  if (day < dayAhead(0)) return 'Today or later';
  return day > dayAhead(MAX_DAYS_AHEAD) ? `At most ${MAX_DAYS_AHEAD} days from today` : null;
}

function priceProblem(text: string, facts: LineFacts | undefined): string | null {
  if (text.trim() === '') return 'Type a price';
  const paise = readRupees(text);
  if (paise === null) return 'Rupees, like 32.50';
  if (!facts || facts.mrpPaise === null) return null;
  const full = withGst(paise, facts.gstRate);
  return full > facts.mrpPaise
    ? `With GST this is ${formatPaise(full)}, more than the MRP of ${formatPaise(facts.mrpPaise)}`
    : null;
}

export const emptyOrder = (storeId: string, supplierId = ''): OrderInput => ({
  storeId,
  supplierId,
  expectedOn: '',
  note: '',
  lines: []
});

export const orderToInput = ({ order, lines }: PurchaseOrderDetail): OrderInput => ({
  storeId: order.store.id,
  supplierId: order.supplier.id,
  expectedOn: order.expected_on,
  note: order.note ?? '',
  lines: lines.map((line) => ({
    id: line.pack_size_id,
    pieces: String(line.pieces),
    price: toRupees(line.price_paise)
  }))
});

/** A new line starts with what the store needs and the last price. */
export const newLine = (id: string, { suggested, lastPaise }: LineFacts): LineInput => ({
  id,
  pieces: suggested ? String(suggested) : '',
  price: lastPaise === null ? '' : toRupees(lastPaise)
});

export const toOrderBody = (input: OrderInput): Omit<UpdateOrderBody, 'version'> => ({
  supplier_id: input.supplierId,
  expected_on: input.expectedOn,
  note: input.note.trim() || null,
  lines: input.lines.map(({ id, pieces, price }) => ({
    pack_size_id: id,
    pieces: readPieces(pieces)!,
    price_paise: readRupees(price)!
  }))
});

/** Backend field names -> form fields. A refused line says its product in the message. */
export const ORDER_FIELDS = {
  store_id: 'storeId',
  supplier_id: 'supplierId',
  email: 'supplierId',
  expected_on: 'expectedOn',
  note: 'note',
  lines: 'lines'
} as const satisfies Record<string, keyof OrderInput>;
