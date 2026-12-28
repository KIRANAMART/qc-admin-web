import { describe, expect, it } from 'vitest';
import type { CouponStatus } from '../types';
import { changeDetails, changeTitle } from './lib/change-text';
import {
  cannotSwitchOn,
  inPlaces,
  offerText,
  tabOf,
  usedText,
  validText,
  whereText
} from './lib/coupon-text';
import { longMoment, toIso, toMoment } from './lib/ist';
import { placeFilter } from './lib/place-filter';
import { discountOn, exampleItems, staysFrom, veryHigh } from './lib/preview';
import { reportDays } from './lib/report-days';
import { scopeChoices } from './lib/scope-choices';
import {
  changedCount,
  copyToInput,
  couponSchema,
  couponToInput,
  emptyCoupon,
  toCouponBody,
  type CouponInput
} from './schemas/coupon';
import {
  coupon,
  couponChange,
  couponValues,
  delhi40,
  diwali25,
  fresh20,
  newYear100,
  NOW,
  rain20,
  sorry75
} from './test-utils';

const now = NOW.getTime();
const off = (rupees: number, min: number) => ({
  type: 'flat' as const,
  amount_paise: rupees * 100,
  percent: null,
  max_discount_paise: null,
  min_order_paise: min * 100
});
const part = (percent: number, max: number, min: number) => ({
  type: 'percent' as const,
  amount_paise: null,
  percent,
  max_discount_paise: max * 100,
  min_order_paise: min * 100
});

describe('texts of a coupon', () => {
  it('writes the discount, the days, the place and the uses', () => {
    expect(offerText(coupon())).toBe('₹50 off from ₹299');
    expect(offerText(fresh20)).toBe('20% off, up to ₹100 from ₹199');
    expect(offerText({ ...fresh20, min_order_paise: 0 })).toBe('20% off, up to ₹100');
    expect(validText(fresh20, now)).toBe('20 Dec to 5 Jan');
    expect(validText(newYear100, now)).toBe('31 Dec, 18:00 to 1 Jan');
    expect(validText(diwali25, Date.parse('2027-02-01'))).toBe('1 Nov 2026 to 12 Nov 2026');
    expect(whereText(rain20)).toBe('Bengaluru, Delhi');
    expect(
      whereText({
        scope_type: 'store',
        places: [1, 2, 3].map((n) => ({ id: `${n}`, name: '', code: '' }))
      })
    ).toBe('3 stores');
    expect(usedText(coupon())).toBe('1,284 of 5,000');
    expect(usedText(sorry75)).toBe('23, no limit');
    expect(inPlaces('city', ['Bengaluru', 'Delhi'])).toBe('Bengaluru and Delhi');
    expect(inPlaces('all', [])).toBe('all cities');
  });

  it('knows the tab of every status', () => {
    const tabs: Record<CouponStatus, string> = {
      live: 'live',
      starts_later: 'starts_later',
      used_up: 'finished',
      ended: 'finished',
      switched_off: 'finished'
    };
    for (const [status, tab] of Object.entries(tabs))
      expect(tabOf(status as CouponStatus)).toBe(tab);
  });

  it('says why a coupon can not be switched on', () => {
    expect(cannotSwitchOn(rain20, now)).toBeNull();
    expect(cannotSwitchOn(diwali25, now)).toBe('It ended on 12 November');
    expect(cannotSwitchOn(delhi40, now)).toBe('Every use is taken');
  });

  it('keeps Indian time, whatever the time zone of the computer', () => {
    expect(toMoment('2026-12-31T12:30:00Z')).toEqual({ date: '2026-12-31', time: '18:00' });
    expect(toMoment('2027-01-15T23:59:59+05:30')).toEqual({ date: '2027-01-15', time: '23:59' });
    expect(toIso({ date: '2027-01-02', time: '00:00' })).toBe('2027-01-02T00:00:00+05:30');
    expect(toIso({ date: '', time: '00:00' })).toBeNull();
    expect(longMoment(newYear100.starts_at, '00:00', now)).toBe('31 December, 18:00');
  });

  it('writes a change as old and new value', () => {
    expect(changeTitle(couponChange())).toBe('Orders in total 1,000 → 5,000');
    expect(changeDetails(couponChange())).toEqual([]);
    const two = couponChange({
      before: couponValues({ total_limit: null, ends_at: '2026-12-31T23:59:59+05:30' }),
      changed_fields: ['total_limit', 'ends_at']
    });
    expect(changeTitle(two)).toBe('2 values changed');
    expect(changeDetails(two)).toEqual(['End 31 Dec → 15 Jan', 'Orders in total no limit → 5,000']);
    expect(changeDetails(couponChange({ action: 'added', before: null }))).toEqual([
      '₹50 off from ₹299, All cities'
    ]);
    expect(changeTitle(couponChange({ action: 'switched_off' }))).toBe('Switched off');
  });
});

describe('preview', () => {
  it('works like the backend: down to whole rupees, then the maximum', () => {
    expect(discountOn(part(20, 100, 199), 32_700)).toBe(6_500);
    expect(discountOn(part(20, 100, 199), 64_000)).toBe(10_000);
    expect(discountOn(part(20, 100, 199), 19_800)).toBe(0);
    expect(discountOn(off(50, 299), 29_900)).toBe(5_000);
  });

  it('picks an example, and says from where the discount stays the same', () => {
    expect([0, 9_900, 34_900, 59_900].map(exampleItems)).toEqual([40_000, 9_900, 40_000, 65_000]);
    expect(staysFrom(part(15, 75, 199))).toBe(50_000);
    expect(staysFrom(off(50, 299))).toBeNull();
  });

  it('warns from half of the smallest order on', () => {
    expect(veryHigh(off(60, 99))).toEqual({ items: 9_900, off: 6_000, percent: 61 });
    expect(veryHigh(part(60, 30, 99))).toBeNull();
    expect(veryHigh(off(50, 299))).toBeNull();
  });
});

const good = (overrides: Partial<CouponInput> = {}): CouponInput => ({
  ...emptyCoupon(),
  code: 'weekend60',
  amount: '60',
  minOrder: '349',
  starts: { date: '2027-01-02', time: '00:00' },
  ends: { date: '2027-01-31', time: '23:59' },
  totalLimit: '1,000',
  perCustomer: '2',
  ...overrides
});
const errors = (input: CouponInput, saved?: Parameters<typeof couponSchema>[0]) =>
  Object.fromEntries(
    (couponSchema(saved, now).safeParse(input).error?.issues ?? []).map(({ path, message }) => [
      path[0],
      message
    ])
  );

describe('couponSchema', () => {
  it('accepts a good coupon and sends paise, capitals and the time zone', () => {
    expect(errors(good())).toEqual({});
    expect(toCouponBody(good())).toEqual({
      code: 'WEEKEND60',
      type: 'flat',
      amount_paise: 6_000,
      min_order_paise: 34_900,
      starts_at: '2027-01-02T00:00:00+05:30',
      ends_at: '2027-01-31T23:59:00+05:30',
      total_limit: 1_000,
      per_customer_limit: 2,
      scope_type: 'all',
      is_listed: true,
      staff_note: null
    });
  });

  it('sends no limit as null, and only the fields of the chosen kind and place', () => {
    const body = toCouponBody(
      good({
        type: 'percent',
        percent: '15',
        maxDiscount: '75',
        totalLimit: '',
        perCustomer: '',
        scope: 'store',
        cities: ['blr'],
        stores: ['s1']
      })
    );
    expect(body).toMatchObject({
      percent: 15,
      max_discount_paise: 7_500,
      total_limit: null,
      per_customer_limit: null,
      place_ids: ['s1']
    });
    expect(body).not.toHaveProperty('amount_paise');
  });

  it('refuses a fixed amount with wrong values', () => {
    expect(
      errors(
        good({
          code: 'NY!',
          amount: '350',
          minOrder: '299',
          ends: { date: '2027-01-01', time: '23:59' },
          totalLimit: '0',
          perCustomer: '20'
        })
      )
    ).toEqual({
      code: 'Use 4 to 15 letters and numbers, no spaces or signs',
      amount: 'Must be less than the item total of ₹299',
      ends: 'Must be after the start',
      totalLimit: 'Enter 1 to 10,00,000 or leave it empty',
      perCustomer: 'Enter 1 to 10 or leave it empty'
    });
    expect(errors(good({ minOrder: '0' }))).toEqual({
      minOrder: 'A fixed amount needs an item total above it'
    });
  });

  it('refuses a percentage with wrong values', () => {
    expect(
      errors(
        good({
          type: 'percent',
          percent: '95',
          minOrder: '',
          starts: { date: '2026-12-01', time: '00:00' },
          ends: { date: '', time: '23:59' },
          scope: 'city'
        })
      )
    ).toEqual({
      percent: 'Enter 1 to 90',
      maxDiscount: 'Enter the largest discount for one order',
      minOrder: 'Enter an amount, 0 for every order',
      starts: "Can't be in the past",
      ends: 'Pick an end date',
      cities: 'Pick at least one city'
    });
  });

  it('allows one year at most', () => {
    const starts = { date: '2027-01-02', time: '00:00' };
    expect(errors(good({ starts, ends: { date: '2028-01-02', time: '00:00' } }))).toEqual({});
    expect(errors(good({ starts, ends: { date: '2028-01-02', time: '00:01' } }))).toEqual({
      ends: 'At most 1 year after the start'
    });
  });

  it('keeps old dates of a saved coupon, but not a limit below its uses', () => {
    const saved = coupon();
    expect(errors(couponToInput(saved), saved)).toEqual({});
    expect(errors(couponToInput(diwali25), diwali25)).toEqual({});
    expect(errors({ ...couponToInput(saved), totalLimit: '1000' }, saved)).toEqual({
      totalLimit: 'Already used 1,284 times. Enter 1,284 or more'
    });
  });

  it('gives a copy no code and no dates, and counts what was changed', () => {
    const copy = copyToInput(coupon());
    expect(copy).toMatchObject({
      code: '',
      amount: '50',
      starts: { date: '' },
      ends: { date: '' }
    });
    const saved = couponToInput(rain20);
    expect(changedCount(saved, saved)).toBe(0);
    expect(changedCount({ ...saved, cities: saved.cities.toReversed() }, saved)).toBe(0);
    expect(
      changedCount({ ...saved, scope: 'all', totalLimit: '900', changeNote: 'x' }, saved)
    ).toBe(2);
  });
});

describe('places and days', () => {
  it('offers a city head only the own city', () => {
    const titles = (all: boolean, whole: boolean, cities: string[], saved?: 'all') =>
      scopeChoices(
        { allCities: all, wholeCities: whole },
        cities.map((name) => ({ name })),
        saved
      ).map(({ title }) => title);
    expect(titles(true, true, ['Bengaluru'])).toEqual([
      'All cities',
      'Chosen cities',
      'Chosen stores'
    ]);
    expect(titles(false, true, ['Bengaluru'])).toEqual(['Only Bengaluru', 'Chosen stores']);
    expect(titles(false, false, ['Bengaluru'])).toEqual(['Chosen stores']);
    expect(titles(false, true, ['Bengaluru'], 'all')[0]).toBe('All cities');
  });

  it('reads the filters of the address', () => {
    expect(placeFilter('city:blr')).toEqual({ city_id: 'blr' });
    expect(placeFilter('store:s1')).toEqual({ store_id: 's1' });
    expect(placeFilter('nonsense')).toEqual({});
    const days = (range: Parameters<typeof reportDays>[0]['range'], from = '', to = '') =>
      reportDays({ range, from, to }, now);
    expect(days('today')).toEqual({ from: '2026-12-28' });
    expect(days('7d')).toEqual({ from: '2026-12-22' });
    expect(days('30d')).toEqual({});
    expect(days('month')).toEqual({ from: '2026-12-01' });
    expect(days('custom', '2026-09-01', '2026-12-27')).toEqual({
      problem: 'Pick 90 days or less. This is 118 days.'
    });
    expect(days('custom', '2026-12-01', '2026-12-27')).toEqual({
      from: '2026-12-01',
      to: '2026-12-27'
    });
  });
});
