import { z } from 'zod';
import { todayInIst } from '@/features/audit-log/lib/url-state';
import type { Coupon, CouponBody, RuleScope } from '../../types';
import { NOTE_MAX, note, toNote } from '../../settings/schemas/note';
import { wholeRupees } from '../../settings/lib/text';
import { readWholeRupees, toWholeRupees } from '../../shared/schemas/rupees';
import type { Offer } from '../lib/coupon-text';
import { DAY_END, DAY_START, toIso, toMoment, type Moment } from '../lib/ist';

export const MAX_CODE = 15;
export const MAX_STAFF_NOTE = NOTE_MAX;
const MAX_PLACES = 50;
const MAX_TOTAL = 1_000_000;
const MAX_EACH = 10;
const MAX_PERCENT = 90;
/** In paise. */
const MAX_DISCOUNT = 500_000;
const MAX_MINIMUM = 5_000_000;
const MIN_DISCOUNT = 100;

/** What the form holds: the boxes as text, both kinds of places, so nothing is lost by switching. */
export interface CouponInput {
  code: string;
  type: Coupon['type'];
  amount: string;
  percent: string;
  maxDiscount: string;
  minOrder: string;
  starts: Moment;
  ends: Moment;
  totalLimit: string;
  perCustomer: string;
  scope: RuleScope;
  cities: string[];
  stores: string[];
  listed: boolean;
  staffNote: string;
  /** Only when editing: goes to the change history. */
  changeNote: string;
}

/** "1,000" -> 1000; null when it is no whole number. */
export function readCount(text: string): number | null {
  const digits = text.replace(/[,\s]/g, '');
  return /^\d{1,9}$/.test(digits) ? Number(digits) : null;
}

const isBetween = (value: number | null, least: number, most: number) =>
  value !== null && value >= least && value <= most;

/** Saved values that change what is allowed: old dates stay fine, and uses can't be taken back. */
export type SavedCoupon = Pick<Coupon, 'starts_at' | 'ends_at' | 'used_count'>;

const oneYearAfter = (iso: string) => {
  const day = toMoment(iso);
  return Date.parse(
    toIso({ ...day, date: `${Number(day.date.slice(0, 4)) + 1}${day.date.slice(4)}` }) ?? iso
  );
};

const sameAs = (typed: Moment, iso?: string) =>
  iso !== undefined && toIso(typed) === toIso(toMoment(iso));

/** PRC-W3.2, one schema for add, copy and edit. The backend checks all of it again. */
export const couponSchema = (saved?: SavedCoupon, now = Date.now()) => {
  const moment = z.object({ date: z.string(), time: z.string() });
  return z
    .object({
      code: z
        .string()
        .trim()
        .regex(/^[A-Za-z0-9]{4,15}$/, 'Use 4 to 15 letters and numbers, no spaces or signs'),
      type: z.enum(['flat', 'percent']),
      amount: z.string(),
      percent: z.string(),
      maxDiscount: z.string(),
      minOrder: z.string(),
      starts: moment,
      ends: moment,
      totalLimit: z.string(),
      perCustomer: z.string(),
      scope: z.enum(['all', 'city', 'store']),
      cities: z.array(z.string()),
      stores: z.array(z.string()),
      listed: z.boolean(),
      staffNote: note,
      changeNote: note
    })
    .superRefine((input, ctx) => {
      const wrong = (path: keyof CouponInput, message: string) =>
        ctx.addIssue({ code: 'custom', path: [path], message });

      const minimum = readWholeRupees(input.minOrder);
      const minimumIsFine = isBetween(minimum, 0, MAX_MINIMUM);
      if (minimum === null) wrong('minOrder', 'Enter an amount, 0 for every order');
      else if (!minimumIsFine) wrong('minOrder', `Enter up to ${wholeRupees(MAX_MINIMUM)}`);

      if (input.type === 'flat') {
        const amount = readWholeRupees(input.amount);
        if (!isBetween(amount, MIN_DISCOUNT, MAX_DISCOUNT)) {
          wrong('amount', 'Enter whole rupees, 1 to 5,000');
        } else if (minimum === 0) {
          wrong('minOrder', 'A fixed amount needs an item total above it');
        } else if (minimumIsFine && amount! >= minimum!) {
          wrong('amount', `Must be less than the item total of ${wholeRupees(minimum!)}`);
        }
      } else {
        if (!isBetween(readCount(input.percent), 1, MAX_PERCENT)) {
          wrong('percent', `Enter 1 to ${MAX_PERCENT}`);
        }
        const most = readWholeRupees(input.maxDiscount);
        if (most === null || most < MIN_DISCOUNT) {
          wrong('maxDiscount', 'Enter the largest discount for one order');
        } else if (most > MAX_DISCOUNT) {
          wrong('maxDiscount', `Enter up to ${wholeRupees(MAX_DISCOUNT)}`);
        }
      }

      const [starts, ends] = [toIso(input.starts), toIso(input.ends)];
      if (!starts) {
        wrong('starts', input.starts.date ? 'Pick a start time' : 'Pick a start date');
      } else if (!sameAs(input.starts, saved?.starts_at) && input.starts.date < todayInIst(now)) {
        wrong('starts', "Can't be in the past");
      }
      if (!ends) {
        wrong('ends', input.ends.date ? 'Pick an end time' : 'Pick an end date');
      } else if (starts && ends <= starts) {
        wrong('ends', 'Must be after the start');
      } else if (!sameAs(input.ends, saved?.ends_at) && Date.parse(ends) < now) {
        wrong('ends', "Can't be in the past. To stop a coupon now, switch it off");
      } else if (starts && Date.parse(ends) > oneYearAfter(starts)) {
        wrong('ends', 'At most 1 year after the start');
      }

      const used = saved?.used_count ?? 0;
      if (input.totalLimit.trim() !== '') {
        const total = readCount(input.totalLimit);
        if (!isBetween(total, 1, MAX_TOTAL)) {
          wrong('totalLimit', 'Enter 1 to 10,00,000 or leave it empty');
        } else if (total! < used) {
          const uses = used.toLocaleString('en-IN');
          wrong('totalLimit', `Already used ${uses} times. Enter ${uses} or more`);
        }
      }
      if (
        input.perCustomer.trim() !== '' &&
        !isBetween(readCount(input.perCustomer), 1, MAX_EACH)
      ) {
        wrong('perCustomer', `Enter 1 to ${MAX_EACH} or leave it empty`);
      }

      for (const [scope, field, one] of [
        ['city', 'cities', 'city'],
        ['store', 'stores', 'store']
      ] as const) {
        if (input.scope !== scope) continue;
        if (input[field].length === 0) wrong(field, `Pick at least one ${one}`);
        else if (input[field].length > MAX_PLACES) wrong(field, `Pick up to ${MAX_PLACES} places`);
      }
    });
};

const NO_DATES = {
  starts: { date: '', time: DAY_START },
  ends: { date: '', time: DAY_END }
};

const rupeesOf = (paise: number | null) => (paise === null ? '' : toWholeRupees(paise));

/** A new coupon: once for each customer, shown in the list. */
export const emptyCoupon = (): CouponInput => ({
  code: '',
  type: 'flat',
  amount: '',
  percent: '',
  maxDiscount: '',
  minOrder: '',
  ...NO_DATES,
  totalLimit: '',
  perCustomer: '1',
  scope: 'all',
  cities: [],
  stores: [],
  listed: true,
  staffNote: '',
  changeNote: ''
});

export function couponToInput(coupon: Coupon): CouponInput {
  const ids = coupon.places.map(({ id }) => id);
  return {
    code: coupon.code,
    type: coupon.type,
    amount: rupeesOf(coupon.amount_paise),
    percent: coupon.percent === null ? '' : String(coupon.percent),
    maxDiscount: rupeesOf(coupon.max_discount_paise),
    minOrder: rupeesOf(coupon.min_order_paise),
    starts: toMoment(coupon.starts_at),
    ends: toMoment(coupon.ends_at),
    totalLimit: coupon.total_limit === null ? '' : String(coupon.total_limit),
    perCustomer: coupon.per_customer_limit === null ? '' : String(coupon.per_customer_limit),
    scope: coupon.scope_type,
    cities: coupon.scope_type === 'city' ? ids : [],
    stores: coupon.scope_type === 'store' ? ids : [],
    listed: coupon.is_listed,
    staffNote: coupon.staff_note ?? '',
    changeNote: ''
  };
}

/** A copy gets its own code and dates. */
export const copyToInput = (coupon: Coupon): CouponInput => ({
  ...couponToInput(coupon),
  ...NO_DATES,
  code: ''
});

/** The discount as typed; null while a box is empty or wrong. */
export function readOffer(
  input: Pick<CouponInput, 'type' | 'amount' | 'percent' | 'maxDiscount' | 'minOrder'>
): Offer | null {
  const minimum = readWholeRupees(input.minOrder);
  if (!isBetween(minimum, 0, MAX_MINIMUM)) return null;
  const base = { type: input.type, min_order_paise: minimum! };
  if (input.type === 'flat') {
    const amount = readWholeRupees(input.amount);
    return isBetween(amount, MIN_DISCOUNT, MAX_DISCOUNT) && amount! < minimum!
      ? { ...base, amount_paise: amount, percent: null, max_discount_paise: null }
      : null;
  }
  const [percent, most] = [readCount(input.percent), readWholeRupees(input.maxDiscount)];
  return isBetween(percent, 1, MAX_PERCENT) && isBetween(most, MIN_DISCOUNT, MAX_DISCOUNT)
    ? { ...base, amount_paise: null, percent, max_discount_paise: most }
    : null;
}

export const placeIds = ({
  scope,
  cities,
  stores
}: Pick<CouponInput, 'scope' | 'cities' | 'stores'>) =>
  scope === 'city' ? cities : scope === 'store' ? stores : [];

/** Null while something is missing; the schema says what. */
export function toCouponBody(input: CouponInput): CouponBody | null {
  const offer = readOffer(input);
  const [starts, ends] = [toIso(input.starts), toIso(input.ends)];
  if (!offer || !starts || !ends) return null;
  const { type, amount_paise, percent, max_discount_paise, min_order_paise } = offer;
  return {
    code: input.code.trim().toUpperCase(),
    type,
    // The API refuses the fields of the other kind.
    ...(type === 'flat' ? { amount_paise } : { percent, max_discount_paise }),
    min_order_paise,
    starts_at: starts,
    ends_at: ends,
    total_limit: readCount(input.totalLimit),
    per_customer_limit: readCount(input.perCustomer),
    scope_type: input.scope,
    ...(input.scope === 'all' ? {} : { place_ids: placeIds(input) }),
    is_listed: input.listed,
    staff_note: toNote(input.staffNote)
  };
}

/** Backend field -> form field, for its messages. */
export const COUPON_FIELDS: Partial<Record<keyof CouponBody | 'change_note', keyof CouponInput>> = {
  code: 'code',
  type: 'type',
  amount_paise: 'amount',
  percent: 'percent',
  max_discount_paise: 'maxDiscount',
  min_order_paise: 'minOrder',
  starts_at: 'starts',
  ends_at: 'ends',
  total_limit: 'totalLimit',
  per_customer_limit: 'perCustomer',
  staff_note: 'staffNote',
  change_note: 'changeNote'
};

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** How many of the saved values are different now. The note for the history is none of them. */
export function changedCount(input: CouponInput, saved: CouponInput): number {
  const fields = (Object.keys(saved) as (keyof CouponInput)[]).filter(
    (field) => !['changeNote', 'scope', 'cities', 'stores'].includes(field)
  );
  const placesMoved =
    input.scope !== saved.scope ||
    !same([...placeIds(input)].toSorted(), [...placeIds(saved)].toSorted());
  return fields.filter((field) => !same(input[field], saved[field])).length + Number(placesMoved);
}
