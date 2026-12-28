import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { batchText } from './adjustments/lib/batch-text';
import {
  adjustSchema,
  emptyAdjustment,
  previewOf,
  toAdjustmentBody,
  type AdjustInput
} from './adjustments/schemas/adjustment';
import { actionOf, durationText, resultText } from './counts/lib/count-text';
import { allMarks, blockedLines, whatChanges } from './counts/lib/review';
import { looksLikeBarcode, saveState } from './counts/lib/save-state';
import { readUnsent, unsentKey, writeUnsent } from './counts/lib/unsent';
import { startSchema, toChoice } from './counts/schemas/start';
import { referenceHref } from './ledger/lib/movement-text';
import { rangeOf } from './ledger/lib/url-state';
import { orderOf } from './low-stock/lib/selection';
import { levelProblems, toLevelsBody } from './low-stock/schemas/levels';
import { daysOf } from './shared/lib/days';
import { inventoryAbilities } from './shared/lib/permissions';
import { signed, signedPaise } from './shared/lib/text';
import { readPieces } from './shared/schemas/pieces';
import { toLevelBody, toLevelInput } from './stock/schemas/level';
import {
  lowStockLine,
  mayAllStock,
  onion,
  reviewCount,
  reviewLines,
  rice,
  stockBatch,
  stockCount,
  stockDetail,
  stockItem
} from './test-utils';
import { whitefield } from '../pricing/test-utils';

const problems = (
  schema: {
    safeParse: (value: unknown) => {
      error?: { issues: { path: PropertyKey[]; message: string }[] };
    };
  },
  value: unknown
) =>
  Object.fromEntries(
    (schema.safeParse(value).error?.issues ?? []).map(({ path, message }) => [
      path.join('.'),
      message
    ])
  );

describe('pieces', () => {
  it('reads whole numbers from 0 to 9,999 only', () => {
    expect(['0', ' 25 ', '9999'].map(readPieces)).toEqual([0, 25, 9999]);
    expect(['', '-1', '1.5', '10000', 'two', '1e3'].map(readPieces)).toEqual(Array(6).fill(null));
  });

  it('writes a sign, also for money', () => {
    expect([signed(3), signed(-1200), signed(0)]).toEqual(['+3', '−1,200', '0']);
    expect([signedPaise(8200), signedPaise(-24_600)]).toEqual(['+₹82.00', '−₹246.00']);
  });
});

describe('days', () => {
  const now = Date.parse('2026-12-28T20:00:00Z');

  it('counts back in Indian time, both days included', () => {
    expect(daysOf({ range: '7d', from: null, to: null }, 90, now)).toEqual({ from: '2026-12-23' });
  });

  it('checks own dates', () => {
    const own = (from: string | null, to: string | null) =>
      daysOf({ range: 'custom', from, to }, 90, now);
    expect(own('2026-12-01', '2026-12-28')).toEqual({ from: '2026-12-01', to: '2026-12-28' });
    expect(own(null, '2026-12-28')).toEqual({ problem: 'Pick a first and a last day.' });
    expect(own('2026-12-28', '2026-12-01')).toEqual({
      problem: 'The first day is after the last day.'
    });
    expect(own('2026-01-01', '2026-12-01')).toEqual({ problem: 'Choose at most 90 days.' });
  });

  it('shortens a year once all products are shown', () => {
    expect([rangeOf(null, true), rangeOf(null, false), rangeOf('365d', false)]).toEqual([
      '30d',
      '7d',
      '90d'
    ]);
  });
});

describe('adjustment', () => {
  const context = { stock: stockItem(), batches: [stockBatch({ pieces: 5 })] };
  const input = (change: Partial<AdjustInput>): AdjustInput => ({
    ...emptyAdjustment,
    reason: 'damaged',
    pieces: '3',
    ...change
  });
  const wrong = (change: Partial<AdjustInput>) => problems(adjustSchema(context), input(change));

  it('needs a reason and pieces that can be taken out', () => {
    expect(wrong({})).toEqual({});
    expect(wrong({ reason: '' })).toHaveProperty('reason', 'Choose a reason');
    expect(wrong({ pieces: '0' })).toEqual({ pieces: 'Enter a whole number from 1' });
    expect(wrong({ pieces: '43' }).pieces).toMatch(/^Only 42 can be taken out. The other 4/);
    expect(wrong({ pieces: '6', batch: 'b1' })).toEqual({
      pieces: 'Only 5 can be taken out. This batch has no more.'
    });
    expect(wrong({ reason: 'found', pieces: '43' })).toEqual({});
  });

  it('asks what was wrong only for a correction', () => {
    expect(wrong({ reason: 'correction' })).toHaveProperty('note');
    expect(wrong({ reason: 'correction', note: 'Typed twice' })).toEqual({});
    expect(wrong({ note: 'abc' })).toHaveProperty('note');
  });

  it('sends what was seen, and a direction only for a correction', () => {
    expect(toAdjustmentBody(input({ note: ' Torn packs ' }), context, 'k1')).toEqual({
      stock_item_id: 'i1',
      reason: 'damaged',
      quantity: 3,
      batch_id: null,
      note: 'Torn packs',
      seen_on_hand: 46,
      idempotency_key: 'k1'
    });
    expect(
      toAdjustmentBody(input({ reason: 'correction', direction: 'add', batch: 'b1' }), context, 'k')
    ).toMatchObject({ direction: 'add', batch_id: null });
  });

  it('shows what changes, and when somebody has to approve it', () => {
    expect(previewOf(input({}), stockDetail())).toEqual({
      pieces: 3,
      change: -3,
      onHand: 43,
      available: 39,
      valuePaise: 8400,
      needsApproval: false
    });
    // 28 rupees a piece: 71 are 1,988 rupees, 72 are 2,016.
    const found = (pieces: string) => previewOf(input({ reason: 'found', pieces }), stockDetail());
    expect([found('71')?.needsApproval, found('72')?.needsApproval]).toEqual([false, true]);
    expect(previewOf(input({}), stockDetail({ piece_value_paise: null }))?.needsApproval).toBe(
      true
    );
    // These were off sale already.
    expect(previewOf(input({}), stockDetail(), 2)?.available).toBe(41);
  });

  it('names a batch', () => {
    expect(batchText(stockBatch({ blocked: 9 }))).toBe(
      'B2411-07, best before 15 Jan 2027, 9 left, 9 off sale'
    );
    expect(batchText(stockBatch({ batch_number: null, expires_on: null }))).toBe(
      'No number, no date, 9 left'
    );
  });
});

describe('reorder level', () => {
  it('goes out with the version, null when empty, for a city only when asked', () => {
    const item = stockItem();
    expect(toLevelInput(item)).toEqual({ level: '20', where: 'this' });
    expect(toLevelBody({ level: '', where: 'this' }, item)).toEqual({
      reorder_level: null,
      version: 3
    });
    expect(toLevelBody({ level: '25', where: 'city' }, item)).toEqual({
      reorder_level: 25,
      version: 3,
      all_city_stores: true
    });
  });

  it('many at once: wrong ones are named', () => {
    const typed = new Map([
      ['i1', { item: stockItem(), text: '15' }],
      ['i2', { item: rice, text: '-5' }]
    ]);
    expect(levelProblems(typed)).toEqual({ i2: 'Enter a whole number from 0 to 9,999' });
    typed.delete('i2');
    expect(toLevelsBody('s1', typed)).toEqual({
      store_id: 's1',
      levels: [{ stock_item_id: 'i1', reorder_level: 15, version: 3 }]
    });
  });
});

describe('counts', () => {
  it('says what is left or what came out', () => {
    expect(resultText(stockCount())).toBe('2 left');
    expect(resultText(reviewCount())).toBe('3 differences, −₹677.00');
    expect(resultText(stockCount({ status: 'cancelled' }))).toBeNull();
    const none = { ...reviewCount().differences!, products: 0 };
    expect(resultText(reviewCount({ status: 'finished', differences: none }))).toBe(
      'No differences'
    );
    expect([durationText(0), durationText(30), durationText(600)]).toEqual([
      'about 1 minute',
      'about 30 minutes',
      'about 10 hours'
    ]);
  });

  it('offers what the person may do', () => {
    const may = { canCount: true, canApproveCounts: false };
    expect(actionOf({ status: 'counting' }, may)).toBe('Go on');
    expect(actionOf({ status: 'to_review' }, may)).toBe('Open');
    expect(actionOf({ status: 'to_review' }, { ...may, canApproveCounts: true })).toBe('Review');
  });

  it('needs something to count, and sends only what fits the choice', () => {
    const input = {
      scope: 'categories' as const,
      categories: [],
      products: [{ id: 'p1', packSize: rice.pack_size! }]
    };
    expect(problems(startSchema, input)).toEqual({ categories: 'Choose at least one category' });
    expect(problems(startSchema, { ...input, scope: 'store' })).toEqual({});
    expect(toChoice('s1', { ...input, scope: 'products' })).toEqual({
      storeId: 's1',
      scope: 'products',
      categoryIds: [],
      packSizeIds: ['p1']
    });
    expect(toChoice('s1', { ...input, scope: 'store' }).packSizeIds).toEqual([]);
  });

  it('leaves out of the total what is counted again', () => {
    const { differences } = reviewCount();
    const [cookies] = reviewLines();
    expect(whatChanges(differences!, new Map())).toEqual({
      products: 3,
      short: { pieces: 33, paise: 75_900 },
      extra: { pieces: 2, paise: 8200 }
    });
    expect(whatChanges(differences!, new Map([['l1', cookies!]]))).toEqual({
      products: 2,
      short: { pieces: 3, paise: 8400 },
      extra: { pieces: 2, paise: 8200 }
    });
    expect(whatChanges(differences!, new Map([['l9', null]])).short).toBeNull();
  });

  it('counts again what open orders need', () => {
    const lines = reviewLines().map((line) => ({ ...line, is_blocked: line.id === 'l2' }));
    expect([...allMarks(new Map(), lines).keys()]).toEqual(['l2']);
    expect(
      blockedLines({ lines: [{ line_id: 'l2', product: 'Rusk, 300 g', counted: 2, reserved: 4 }] })
    ).toEqual([{ id: 'l2', text: 'Rusk, 300 g: 2 on the shelf, 4 in open orders.' }]);
    expect(blockedLines({})).toEqual([]);
  });

  it('tells a barcode from a name, and what is not safe yet', () => {
    expect(looksLikeBarcode('8901063010000')).toBe(true);
    expect(looksLikeBarcode('7 up')).toBe(false);
    const all = { waiting: 0, wrong: 0, saving: false };
    expect(saveState(all).text).toBe('Saved');
    expect(saveState({ ...all, saving: true }).text).toBe('Saving…');
    expect(saveState({ waiting: 3, wrong: 1, saving: true }).text).toBe('3 not sent yet');
  });
});

describe('numbers kept on the device', () => {
  const key = unsentKey('c1', 'me');
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('are read again, and gone once nothing waits', () => {
    const numbers = { l1: { counted: 5, typedAt: '2026-12-28T04:00:00.000Z' } };
    writeUnsent(key, numbers);
    expect(readUnsent(key)).toEqual(numbers);
    expect(readUnsent(unsentKey('c1', 'somebody else'))).toEqual({});
    writeUnsent(key, {});
    expect(localStorage).toHaveLength(0);
  });

  it('leave out what nobody can read', () => {
    localStorage.setItem(key, '{"l1":{"counted":-2,"typedAt":"x"},"l2":null}');
    expect(readUnsent(key)).toEqual({});
    localStorage.setItem(key, 'not json');
    expect(readUnsent(key)).toEqual({});
  });
});

describe('links and rights', () => {
  it('opens what stands behind a movement only for those who may', () => {
    const order = { type: 'order', id: 'o1', number: 'KM-104233' };
    expect(referenceHref(order, mayAllStock)).toBe('/dashboard/orders/o1');
    expect(referenceHref(order, { ...mayAllStock, canOpenOrders: false })).toBeNull();
    expect(referenceHref({ type: 'adjustment', id: 'a1', number: 'AD-000214' }, mayAllStock)).toBe(
      '/dashboard/inventory/adjustments?id=AD-000214'
    );
    const receipt = { type: 'receipt', id: 'g1', number: 'GR-000037' };
    expect(referenceHref(receipt, mayAllStock)).toBe('/dashboard/inventory/inward/GR-000037');
    expect(referenceHref(receipt, { ...mayAllStock, canOpenReceipts: false })).toBeNull();
  });

  it('makes a purchase order for one store only', () => {
    const lines = new Map([
      ['i3', lowStockLine(onion)],
      ['i2', lowStockLine(rice)]
    ]);
    expect(orderOf(lines)).toEqual({
      href: '/dashboard/inventory/purchase-orders/new?store=BLR-01&items=p3%2Cp2'
    });
    lines.set('i9', lowStockLine(stockItem({ id: 'i9' }, whitefield)));
    expect(orderOf(lines)).toEqual({
      problem: 'Choose products of one store only. Now: Indiranagar and Whitefield.'
    });
  });

  it('follows the permissions', () => {
    const admin = inventoryAbilities({
      permissions: ['*'],
      role: 'super_admin',
      scopeLevel: 'platform'
    });
    expect(admin).toMatchObject({ canApproveCounts: true, isSuperAdmin: true, canOrder: true });
    const manager = inventoryAbilities({
      permissions: ['inventory.audits.view', 'inventory.audits.edit'],
      role: 'store_manager',
      scopeLevel: 'stores'
    });
    expect(manager).toMatchObject({
      canCount: true,
      canApproveCounts: false,
      canAdjust: false,
      wholeCities: false
    });
  });
});
