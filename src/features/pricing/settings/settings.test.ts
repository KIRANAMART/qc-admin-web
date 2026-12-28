import { describe, expect, it } from 'vitest';
import type { SessionUser } from '@/lib/auth/types';
import { codChangeTitle } from '../cod/lib/cod-text';
import { codSchema, codToInput, readMax } from '../cod/schemas/cod';
import { payout } from '../commission/lib/payout';
import { rateChangeTitle } from '../commission/lib/rate-text';
import { readRate } from '../commission/schemas/rate';
import {
  chargesText,
  deliveryLines,
  deliveryText,
  feeChangeDetails,
  risingStep,
  smallCartAboveFree
} from '../fees/lib/fees-text';
import { feesHint, findPlace, ownPlacesIn, placeName, usedBy } from '../fees/lib/places';
import { stepReach } from '../fees/lib/steps';
import { chargesSchema, chargesToInput, readCharges } from '../fees/schemas/charges';
import { deliverySchema, deliveryToInput, readDelivery } from '../fees/schemas/delivery-fees';
import { feesHref, vendorRateHref } from '../shared/lib/paths';
import { commissionAbilities, mayOpenCommission } from '../shared/lib/permissions';
import { readWholeRupees } from '../shared/schemas/rupees';
import { exampleBill, gstInside } from './lib/example-bill';
import { listOf, shortListOf } from './lib/text';
import {
  codChange,
  codSetting,
  deliveryFees,
  extraCharges,
  feeChange,
  rateChange,
  samplePlaces
} from './test-utils';

const problems = (input: Parameters<typeof deliverySchema.safeParse>[0]) =>
  Object.fromEntries(
    (deliverySchema.safeParse(input).error?.issues ?? []).map(({ path, message }) => [
      path.join('.'),
      message
    ])
  );
const step = (from: string, fee: string) => ({ from, fee });

describe('whole rupees', () => {
  it('takes zero and commas, but no paise and no empty box', () => {
    expect(['0', '25', '1,000', '25.00'].map(readWholeRupees)).toEqual([0, 2500, 100_000, 2500]);
    expect(['', '5.50', '-3', 'abc', '39,50'].map(readWholeRupees)).toEqual(Array(5).fill(null));
  });
});

describe('delivery fee steps', () => {
  it('takes steps that rise, and never free', () => {
    expect(problems({ steps: [step('0', '25'), step('99', '0')], freeFrom: '199' })).toEqual({});
    expect(readDelivery({ steps: [step('0', '25')], freeFrom: '' })).toEqual(
      deliveryFees([[0, 25]], null)
    );
  });

  it('names every problem at once', () => {
    expect(
      problems({ steps: [step('0', ''), step('99', '15'), step('80', '10')], freeFrom: '90' })
    ).toEqual({
      'steps.0.fee': 'Enter a fee from 0 to 200, whole rupees',
      'steps.2.from': 'Must be more than ₹99, the step before',
      freeFrom: 'Must be more than ₹99, the last step'
    });
  });

  it.each([
    ['99', '99', 'Must be more than ₹99, the step before'],
    ['99', '', 'Enter an amount from 1 to 10,000, whole rupees'],
    ['99', '99.50', 'Enter an amount from 1 to 10,000, whole rupees'],
    ['99', '10001', 'Enter an amount from 1 to 10,000, whole rupees']
  ])('refuses the step %s, %s', (second, third, message) => {
    const steps = [step('0', '25'), step(second, '15'), step(third, '10')];
    expect(problems({ steps, freeFrom: '' })).toEqual({ 'steps.2.from': message });
  });

  it('refuses a fee above 200 and free delivery from 0', () => {
    expect(problems({ steps: [step('0', '201')], freeFrom: '0' })).toEqual({
      'steps.0.fee': 'Enter a fee from 0 to 200, whole rupees',
      freeFrom: 'Enter 1 to 10,000, whole rupees, or leave it empty'
    });
  });

  it('allows 1 to 5 steps', () => {
    const steps = (count: number) =>
      Array.from({ length: count }, (_, i) => step(String(i * 50), '10'));
    expect(deliverySchema.safeParse({ steps: steps(5), freeFrom: '' }).success).toBe(true);
    expect(deliverySchema.safeParse({ steps: steps(6), freeFrom: '' }).success).toBe(false);
    expect(deliverySchema.safeParse({ steps: [], freeFrom: '' }).success).toBe(false);
  });

  it('gives the saved fees back unchanged', () => {
    const fees = deliveryFees();
    expect(readDelivery(deliveryToInput(fees))).toEqual(fees);
  });

  it('says up to where a step counts', () => {
    const input = { steps: [step('0', '25'), step('99', '15')], freeFrom: '199' };
    expect([0, 1].map((i) => stepReach(input, i))).toEqual([
      'For orders up to ₹98.99',
      'For orders up to ₹198.99'
    ]);
    expect(stepReach({ ...input, freeFrom: '' }, 1)).toBe('For all bigger orders');
    expect(stepReach({ ...input, freeFrom: '90' }, 1)).toBeNull();
  });

  it('finds a bigger order that pays more', () => {
    expect(risingStep(deliveryFees())).toBeNull();
    expect(
      risingStep(
        deliveryFees([
          [0, 15],
          [99, 25]
        ])
      )?.from.from_paise
    ).toBe(9900);
  });
});

describe('small cart and handling fee', () => {
  const input = chargesToInput(extraCharges());
  const messages = (changed: Partial<typeof input>) =>
    (chargesSchema.safeParse({ ...input, ...changed }).error?.issues ?? []).map(
      ({ path, message }) => `${path.join('.')}: ${message}`
    );

  it('checks every amount', () => {
    expect(messages({ below: '0', smallCartFee: '250', handlingFee: '5.5' })).toEqual([
      'below: Enter 1 to 1,000, whole rupees',
      'smallCartFee: Enter 1 to 200, whole rupees',
      'handlingFee: Enter 1 to 50, whole rupees'
    ]);
  });

  it('keeps the amounts of a fee that is off', () => {
    const off = { ...input, smallCartOn: false, smallCartFee: '', handlingOn: false };
    expect(readCharges(off, extraCharges())).toEqual(
      extraCharges({ small_cart_on: false, handling_on: false })
    );
  });

  it('compares the small cart limit with free delivery', () => {
    const until = (paise: number) => extraCharges({ small_cart_below_paise: paise });
    expect(smallCartAboveFree(until(24_900), deliveryFees())).toBe(19_900);
    expect(smallCartAboveFree(until(19_900), deliveryFees())).toBeNull();
    expect(smallCartAboveFree(until(24_900), deliveryFees(undefined, null))).toBeNull();
  });
});

describe('example bill', () => {
  const bill = (total: number) => exampleBill(total, deliveryFees(), extraCharges());

  it('follows the rules of the backend', () => {
    expect(bill(8_000)).toMatchObject({ delivery: 2500, smallCart: 2000, toPay: 13_000 });
    expect(bill(9_899).smallCart).toBe(2000);
    // Exactly the limit is no small cart any more, and the next step.
    expect(bill(9_900)).toMatchObject({ delivery: 1500, smallCart: 0, toFree: 10_000 });
    expect(bill(19_900)).toMatchObject({ delivery: 0, handling: 500, toFree: null });
  });

  it('works out the GST that is inside', () => {
    expect(gstInside(2_000, 18)).toBe(305);
  });
});

describe('places', () => {
  const places = samplePlaces();
  const at = (code: string | null) => findPlace(places, code)!;

  it('finds a place by its code', () => {
    expect(placeName(at(null))).toBe('All cities');
    expect(placeName(at('blr-04'))).toBe('HSR Layout, BLR-04');
    expect(findPlace(places, 'XXX')).toBeUndefined();
  });

  it('says where the fees come from', () => {
    expect(feesHint(places, at('BLR-01'), 'delivery')).toBe('Store in Bengaluru. Uses Bengaluru');
    expect(feesHint(places, at('BLR-01'), 'charges')).toBe('Store in Bengaluru. Uses the default');
    expect(ownPlacesIn(places, at(null), 'delivery').map(placeName)).toEqual([
      'Bengaluru',
      'HSR Layout, BLR-04'
    ]);
    expect(ownPlacesIn(places, at('BLR'), 'delivery')).toHaveLength(1);
    expect(usedBy(places, at('BLR'), 'delivery')).toBe('Used by 1 of 2 stores');
    expect(usedBy(places, at('BLR'), 'charges')).toBe('Used by all 2 stores');
  });
});

describe('texts', () => {
  it('describes fees and their changes', () => {
    expect(deliveryText(deliveryFees())).toBe('₹25, from ₹99 ₹15, free from ₹199');
    expect(chargesText(extraCharges({ handling_on: false }))).toBe(
      'Small cart ₹20 below ₹99, handling off'
    );
    expect(
      deliveryLines(deliveryFees(), deliveryFees([[0, 25]], null)).map(({ after }) => after)
    ).toEqual(['₹25 from ₹0', 'never']);
    expect(feeChangeDetails(feeChange())).toEqual(['Free delivery from: ₹199 → ₹249']);
    expect(feeChangeDetails(feeChange({ action: 'removed' }))).toEqual([
      '₹25, from ₹99 ₹15, free from ₹249'
    ]);
  });

  it('describes changes of cash and commission', () => {
    expect(codChangeTitle(codChange())).toBe('Bengaluru: on, up to ₹2,000 → on, up to ₹3,000');
    expect(codChangeTitle(codChange({ city_id: null, before: null }))).toBe(
      'Default set: on, up to ₹3,000'
    );
    expect(rateChangeTitle(rateChange())).toBe('Sri Lakshmi Stores 12% → 8%');
    expect(rateChangeTitle(rateChange({ vendor_id: null, old_percent: null }))).toBe(
      'Default rate 8% set'
    );
  });

  it('lists names', () => {
    expect(listOf(['A', 'B', 'C'])).toBe('A, B and C');
    expect(shortListOf(['A', 'B', 'C', 'D', 'E'])).toBe('A, B, C and 2 more');
  });

  it('builds the links', () => {
    expect(feesHref({ tab: 'cod' })).toBe('/dashboard/pricing/fees?tab=cod');
    expect(vendorRateHref('v12')).toBe('/dashboard/finance/commission?rate=v12');
  });
});

describe('cash on delivery', () => {
  it('takes ₹100 to ₹50,000, and no limit while it is off', () => {
    expect(['99', '100', '50,000', '50001', '150.50'].map(readMax)).toEqual([
      null,
      10_000,
      5_000_000,
      null,
      null
    ]);
    const off = { ...codToInput(codSetting()), enabled: false, max: '' };
    expect(codSchema.safeParse(off).success).toBe(true);
    expect(codSchema.safeParse({ ...off, enabled: true }).success).toBe(false);
  });
});

describe('commission', () => {
  it('takes 0 to 50 with 2 decimals', () => {
    expect(['0', '14.55', '50', '50.01', '9.555', ''].map(readRate)).toEqual([
      0,
      14.55,
      50,
      null,
      null,
      null
    ]);
  });

  it('works out what a vendor keeps', () => {
    expect(payout(50_000, 12, 18)).toEqual({ commission: 6000, gst: 1080, vendorGets: 42_920 });
  });

  it('is only for staff of all cities', () => {
    const user = (scopeLevel: SessionUser['scopeLevel']) => ({ scopeLevel });
    expect(mayOpenCommission(user('platform'))).toBe(true);
    expect(mayOpenCommission(user('city'))).toBe(false);
    expect(commissionAbilities({ permissions: ['finance.commission.view'] })).toEqual({
      canEdit: false,
      canViewVendors: false,
      canViewApplications: false,
      canFilterCities: false
    });
  });
});
