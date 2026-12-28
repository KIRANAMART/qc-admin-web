import { describe, expect, it } from 'vitest';
import {
  countedLine,
  inDays,
  mayBuyAll,
  orderDetail,
  pharma,
  purchaseOrder,
  receiptLine,
  riceOrderLine,
  riceReceiptLine,
  orderLine,
  sentOrder,
  supplier,
  toOrder,
  waitingOrder
} from './buying-test-utils';
import { correctBatchSchema } from './batches/schemas/correct-batch';
import { deliveryValue } from './inward/lib/delivery-value';
import { checkOf, lineText, openOf } from './inward/lib/line-state';
import { readUnsentGoods, writeUnsentGoods } from './inward/lib/unsent-goods';
import {
  countField,
  countGoodsSchema,
  countToInput,
  dateProblem,
  littleTimeLeft,
  toCountBody,
  type CountGoodsInput
} from './inward/schemas/count-goods';
import { invoiceSchema } from './inward/schemas/invoice';
import { factsById, priceChange } from './purchase-orders/lib/line-facts';
import { orderActions } from './purchase-orders/lib/order-actions';
import { gstOf, orderSum } from './purchase-orders/lib/order-money';
import { eventText, lateText } from './purchase-orders/lib/order-text';
import { closeSchema, closeText } from './purchase-orders/schemas/close';
import { orderSchema, orderToInput } from './purchase-orders/schemas/order';
import { buyingAbilities } from './shared/lib/permissions';
import { marginDays, moveDay, sellUntil } from './shared/lib/sell-until';
import { gstinProblem } from './suppliers/lib/gstin';
import { licenceProblems } from './suppliers/lib/supplier-text';
import {
  emptySupplier,
  supplierSchema,
  supplierToInput,
  toSupplierBody
} from './suppliers/schemas/supplier';
import type { GoodsReceiptLine } from './types';

interface Checked {
  success: boolean;
  error?: { issues: { path: PropertyKey[]; message: string }[] };
}
/** "batches.0.expiresOn" -> what is wrong with it. */
const problems = ({ error }: Checked) =>
  Object.fromEntries((error?.issues ?? []).map(({ path, message }) => [path.join('.'), message]));

describe('counting goods that came in (GRN)', () => {
  const batch = { pieces: '', batchNumber: '', expiresOn: inDays(150), mrp: '35' };
  const input = (changes: Partial<CountGoodsInput> = {}): CountGoodsInput => ({
    ...countToInput(receiptLine()),
    batches: [batch],
    ...changes
  });
  const check = (changes: Partial<CountGoodsInput>, line: Partial<GoodsReceiptLine> = {}) =>
    problems(countGoodsSchema(receiptLine(line)).safeParse(input(changes)));

  it('fills in the ordered number, but never the date or the batch', () => {
    expect(countToInput(receiptLine())).toMatchObject({
      came: '20',
      refuses: 'no',
      batches: [{ batchNumber: '', expiresOn: '', mrp: '35.00' }]
    });
    expect(check({})).toEqual({});
  });

  it.each(['', '2.5', '-1', 'ten', '10000'])('refuses "%s" as a number of pieces', (came) => {
    expect(check({ came })).toHaveProperty('came');
  });

  it('takes 0: nothing came, so there is no batch to describe', () => {
    const nothing = input({ came: '0', batches: [{ ...batch, expiresOn: '' }] });
    expect(problems(countGoodsSchema(receiptLine()).safeParse(nothing))).toEqual({});
    expect(toCountBody(nothing, receiptLine())).toEqual({
      came: 0,
      refused: 0,
      refuse_reason: null,
      batches: []
    });
  });

  it('never refuses more than came, and wants a reason', () => {
    expect(check({ came: '5', refuses: 'yes', refused: '6' })).toEqual({
      refused: 'Only 5 came',
      reason: 'Choose why'
    });
    expect(check({ refuses: 'yes', refused: '0', reason: 'damaged' })).toHaveProperty('refused');
  });

  it('keeps at most 10% more than ordered', () => {
    expect(check({ came: '22', extra: 'keep' })).toEqual({});
    expect(check({ came: '25', extra: 'keep' })).toEqual({
      came: 'At most 22 can be kept. Refuse 3 or more'
    });
    const some = { came: '25', refuses: 'too_many', reason: 'not_ordered' } as const;
    expect(check({ ...some, refused: '2' })).toHaveProperty('refused');
    expect(check({ ...some, refused: '3' })).toEqual({});
  });

  it('sends a few pieces too many back when nobody keeps them', () => {
    expect(toCountBody(input({ came: '22' }), receiptLine())).toMatchObject({
      came: 22,
      refused: 2,
      refuse_reason: 'not_ordered',
      batches: [{ pieces: 20 }]
    });
    expect(toCountBody(input({ came: '22', extra: 'keep' }), receiptLine())).toMatchObject({
      refused: 0,
      batches: [{ pieces: 22 }]
    });
  });

  it('wants the pieces of several batches to add up to what stays', () => {
    const two = (first: string, second: string) => [
      { ...batch, pieces: first, batchNumber: 'A' },
      { ...batch, pieces: second, batchNumber: 'B' }
    ];
    expect(check({ batches: two('12', '8') })).toEqual({});
    expect(check({ batches: two('12', '6') })).toEqual({
      'batches.1.pieces': 'Together 18, but 20 came. Which batch are the other 2?'
    });
    expect(check({ batches: two('12', '9') })['batches.1.pieces']).toMatch(/^Together 21/);
    expect(
      check({ refuses: 'yes', refused: '2', reason: 'damaged', batches: two('12', '8') })
    ).toHaveProperty(['batches.1.pieces'], 'Together 20, but only 18 go into the stock');
    expect(check({ batches: two('12', '') })).toHaveProperty(['batches.1.pieces']);
  });

  it('refuses the same batch twice', () => {
    const same = { ...batch, batchNumber: 'A' };
    expect(
      check({
        batches: [
          { ...same, pieces: '12' },
          { ...same, batchNumber: ' a ', pieces: '8' }
        ]
      })
    ).toEqual({ 'batches.1.pieces': 'This batch is here twice. Add the pieces up' });
  });

  it('wants a date for food and a number for medicines', () => {
    const empty = [{ ...batch, expiresOn: '' }];
    expect(check({ batches: empty })).toHaveProperty(['batches.0.expiresOn']);
    expect(check({ batches: empty }, { needs_date: false })).toEqual({});
    expect(check({}, { needs_batch_number: true })).toHaveProperty(['batches.0.batchNumber']);
  });

  it('knows dates that are over, too close or typed wrong', () => {
    const today = '2026-12-28';
    const biscuits = { shelf_life_days: 100 };
    expect(dateProblem('2026-12-27', biscuits, today)?.kind).toBe('over');
    // 30 of the 100 days are not for customers.
    expect(dateProblem('2027-01-26', biscuits, today)?.kind).toBe('too_close');
    expect(dateProblem('2027-01-27', biscuits, today)).toBeNull();
    expect(dateProblem('2027-05-08', biscuits, today)).toBeNull();
    expect(dateProblem('2027-05-09', biscuits, today)?.kind).toBe('typo');
    expect(littleTimeLeft('2027-02-10', biscuits, today)).toMatch(/11 Jan/);
    expect(littleTimeLeft('2027-03-10', biscuits, today)).toBeNull();
  });

  it('puts what the backend refuses to the right field', () => {
    expect(countField('batches.1.expires_on')).toBe('batches[1].expiresOn');
    expect(countField('refuse_reason')).toBe('reason');
    expect(countField('something_new')).toBe('came');
  });

  it('says in words how a line went', () => {
    expect(checkOf(receiptLine())).toBe('not_counted');
    expect(checkOf(countedLine(receiptLine()))).toBe('ok');
    const short = countedLine(receiptLine(), 18);
    expect(checkOf(short)).toBe('short');
    expect(openOf(short)).toBe(2);
    expect(lineText(short)).toMatch(/^2 missing\. B2612-01, best before/);
    const refused = countedLine(receiptLine(), 20, { refused: 2, refuse_reason: 'damaged' });
    expect(checkOf(refused)).toBe('refused');
    expect(openOf(refused)).toBe(2);
    expect(lineText(refused)).toMatch(/18 into stock, 2 refused \(damaged\)/);
  });

  it('works out what came at the prices of the order', () => {
    const lines = [countedLine(receiptLine(), 18), countedLine(riceReceiptLine)];
    // 18 × 27 = 486 + 24.30 GST; 10 × 480 = 4,800 + 240 GST.
    expect(deliveryValue(lines, [orderLine(), riceOrderLine])).toBe(555_030);
    expect(deliveryValue(lines, [orderLine()])).toBeNull();
  });

  it('keeps unsent numbers on the device, and nothing that is broken', () => {
    const body = { came: 3, refused: 0, refuse_reason: null, batches: [] };
    writeUnsentGoods('k', { gl1: body });
    expect(readUnsentGoods('k')).toEqual({ gl1: body });
    window.localStorage.setItem('k', '{"gl1":{"came":"x"}}');
    expect(readUnsentGoods('k')).toEqual({});
    window.localStorage.setItem('k', 'oops');
    expect(readUnsentGoods('k')).toEqual({});
    writeUnsentGoods('k', {});
    expect(window.localStorage.getItem('k')).toBeNull();
  });

  it('checks the invoice', () => {
    const invoice = { number: 'ND/1', date: inDays(0), total: '' };
    expect(invoiceSchema.safeParse(invoice).success).toBe(true);
    expect(
      problems(invoiceSchema.safeParse({ number: ' ', date: inDays(1), total: 'x' }))
    ).toMatchObject({
      date: 'Not after today',
      number: expect.any(String),
      total: expect.any(String)
    });
    expect(problems(invoiceSchema.safeParse({ ...invoice, date: inDays(-400) }))).toHaveProperty(
      'date'
    );
  });
});

describe('the last day to sell', () => {
  it('takes 30% of the shelf life off, at most 45 days', () => {
    expect([1, 10, 100, 150, 365, null].map(marginDays)).toEqual([1, 3, 30, 45, 45, 45]);
    expect(sellUntil('2027-01-15', 10)).toBe('2027-01-12');
    expect(moveDay('2028-02-28', 1)).toBe('2028-02-29');
  });
});

describe('a purchase order', () => {
  const facts = factsById([toOrder()], 'sup1');
  const input = {
    storeId: 's1',
    supplierId: 'sup1',
    expectedOn: inDays(2),
    note: '',
    lines: [{ id: 'p1', pieces: '20', price: '27' }]
  };
  const check = (changes: Partial<typeof input>) =>
    problems(orderSchema(facts).safeParse({ ...input, ...changes }));

  it('checks pieces, prices and the day', () => {
    expect(check({})).toEqual({});
    expect(check({ lines: [{ id: 'p1', pieces: '0', price: '' }] })).toEqual({
      'lines.0.pieces': 'Whole number from 1 to 9,999',
      'lines.0.price': 'Type a price'
    });
    expect(check({ expectedOn: inDays(-1) })).toEqual({ expectedOn: 'Today or later' });
    expect(check({ expectedOn: inDays(61) })).toHaveProperty('expectedOn');
    expect(check({ storeId: '', supplierId: '' })).toEqual({
      storeId: 'Choose a store',
      supplierId: 'Choose a supplier'
    });
  });

  it('refuses a price that is above the MRP with GST', () => {
    // 33.33 + 5% = 35.00; one paisa more is above the MRP of 35.
    expect(check({ lines: [{ id: 'p1', pieces: '1', price: '33.33' }] })).toEqual({});
    expect(check({ lines: [{ id: 'p1', pieces: '1', price: '33.34' }] })).toHaveProperty([
      'lines.0.price'
    ]);
  });

  it('rounds GST per line like the backend', () => {
    expect(gstOf(1010, 5)).toBe(51);
    expect(gstOf(1009, 5)).toBe(50);
    expect(gstOf(3333, 0.25)).toBe(8);
    expect(orderSum(input.lines, facts)).toEqual({
      products: 1,
      pieces: 20,
      goods: 54_000,
      gst: 2700,
      total: 56_700
    });
    expect(orderSum([{ id: 'p1', pieces: 'x', price: '27' }], facts).total).toBe(0);
  });

  it('opens a saved order with its values', () => {
    expect(orderToInput(orderDetail()).lines).toEqual([
      { id: 'p1', pieces: '20', price: '27.00' },
      { id: 'p2', pieces: '10', price: '480.00' }
    ]);
  });

  it('marks prices that moved by 10% or more', () => {
    expect(priceChange(2900, 2700)).toBeNull();
    expect(priceChange(3200, 2700)).toBe('19% more than last time');
    expect(priceChange(2000, 2700)).toBe('26% less than last time');
    expect(priceChange(2700, null)).toBeNull();
  });

  it('offers only what the status and the rights allow', () => {
    expect(orderActions(purchaseOrder(), mayBuyAll)).toMatchObject({
      edit: true,
      remove: true,
      approve: false,
      receive: false,
      copy: false
    });
    expect(orderActions(waitingOrder, mayBuyAll)).toMatchObject({ approve: true, sendBack: true });
    expect(orderActions(waitingOrder, { ...mayBuyAll, canApproveOrders: false })).toMatchObject({
      approve: false,
      sendBack: false
    });
    expect(orderActions(sentOrder(), mayBuyAll)).toMatchObject({
      edit: false,
      receive: true,
      cancel: true,
      close: false,
      copy: true
    });
    expect(orderActions(sentOrder({ status: 'partly_received' }), mayBuyAll)).toMatchObject({
      cancel: false,
      close: true
    });
  });

  it('says how late it is and what happened', () => {
    const now = Date.parse('2026-12-28T06:00:00+05:30');
    expect(lateText({ late: true, expected_on: '2026-12-26' }, now)).toBe('2 days late');
    expect(lateText({ late: false, expected_on: '2026-12-26' }, now)).toBeNull();
    expect(eventText({ type: 'sent', note: null })).toBe('sent the order by hand');
    expect(eventText({ type: 'closed', note: null })).toBe('closed the order, all pieces came');
  });

  it('wants a reason to close it', () => {
    expect(closeSchema.safeParse({ reason: 'no_more', other: '' }).success).toBe(true);
    expect(closeSchema.safeParse({ reason: 'other', other: 'bad' }).success).toBe(false);
    expect(closeText({ reason: 'other', other: ' Shop is closed ' })).toBe('Shop is closed');
  });
});

describe('a supplier', () => {
  const input = supplierToInput(supplier());
  const check = (changes: Partial<typeof input>) =>
    problems(supplierSchema.safeParse({ ...input, ...changes }));

  it('knows a GSTIN with a typing mistake', () => {
    for (const good of ['29AAKFM4821C1ZD', '29AAPFN7730R1Z6', '29ABCFS1946K1ZS']) {
      expect(gstinProblem(good)).toBeNull();
    }
    expect(gstinProblem('29AAKFM4812C1ZD')).not.toBeNull();
    expect(gstinProblem('29AAKFM4821C1Z')).not.toBeNull();
    expect(check({ gstin: '' })).toHaveProperty('gstin');
    expect(check({ gstin: '', registered: 'no' })).toEqual({});
  });

  it('asks for the licence of what it sells', () => {
    expect(check({})).toEqual({});
    expect(check({ fssaiNumber: '123' })).toEqual({ fssaiNumber: '14 numbers, now 3' });
    expect(check({ sells: ['medicines'] })).toEqual({
      drugNumber: 'Type the licence number',
      drugUntil: 'Choose a date'
    });
    expect(check({ sells: ['other'], fssaiNumber: '', fssaiUntil: '' })).toEqual({});
    expect(check({ sells: [] })).toEqual({ sells: 'Tick at least one' });
  });

  it('checks contact, terms and cities', () => {
    expect(
      Object.keys(
        check({
          mobile: '12345 67890',
          email: 'x@',
          pincode: '0123',
          leadDays: '31',
          minOrder: 'x',
          cityIds: []
        })
      ).toSorted()
    ).toEqual(['cityIds', 'email', 'leadDays', 'minOrder', 'mobile', 'pincode']);
    expect(check({ mobile: '98450 00102' })).toEqual({});
  });

  it('starts empty and sends only papers that belong to the goods', () => {
    expect(supplierSchema.safeParse(emptySupplier()).success).toBe(false);
    expect(toSupplierBody(input)).toMatchObject({
      phone: '+919845000102',
      payment_days: 15,
      lead_days: 2,
      min_order_paise: 200_000,
      drug_licence_number: null
    });
    expect(toSupplierBody({ ...input, sells: ['other'], registered: 'no' })).toMatchObject({
      gstin: null,
      fssai_number: null,
      fssai_until: null
    });
  });

  it('names papers that ended', () => {
    expect(licenceProblems(supplier())).toEqual([]);
    expect(licenceProblems(pharma)).toMatchObject([{ goods: 'medicines', ended: true }]);
  });
});

describe('a batch and its date', () => {
  it('can be corrected with a reason, not to before the day it came', () => {
    const schema = correctBatchSchema({ received_on: '2026-11-24' });
    const input = { batchNumber: '', expiresOn: '2027-01-15', reason: 'Typed wrong' };
    expect(schema.safeParse(input).success).toBe(true);
    expect(
      Object.keys(problems(schema.safeParse({ ...input, expiresOn: '2026-11-23', reason: 'x' })))
    ).toEqual(['expiresOn', 'reason']);
  });
});

describe('rights for buying', () => {
  it('leaves suppliers to staff of whole cities', () => {
    const all = buyingAbilities({ permissions: ['*'], scopeLevel: 'stores' });
    expect(all).toMatchObject({ canAddSuppliers: false, canViewSuppliers: true, canReceive: true });
    const city = buyingAbilities({
      permissions: ['inventory.suppliers.create', 'inventory.inward.view'],
      scopeLevel: 'city'
    });
    expect(city).toMatchObject({ canAddSuppliers: true, canReceive: false, allCities: false });
  });
});
