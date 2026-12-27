import { describe, expect, it } from 'vitest';
import { brand } from '../test-utils';
import { isStricter, priceRuleLabel } from './lib/price-rule';
import { brandSchema, brandToInput, emptyBrand, toBrandBody } from './schemas/brand';

const rule = (
  price_rule: 'up_to_mrp' | 'mrp_only' | 'max_discount',
  percent: number | null = null
) => ({
  price_rule,
  max_discount_percent: percent
});

describe('price rule', () => {
  it('has a label for each', () => {
    expect(priceRuleLabel(rule('up_to_mrp'))).toBe('Up to MRP');
    expect(priceRuleLabel(rule('mrp_only'))).toBe('MRP only');
    expect(priceRuleLabel(rule('max_discount', 10))).toBe('Discount up to 10%');
  });
  it.each([
    [rule('mrp_only'), rule('up_to_mrp'), true],
    [rule('max_discount', 10), rule('up_to_mrp'), true],
    [rule('max_discount', 5), rule('max_discount', 10), true],
    [rule('max_discount', 10), rule('max_discount', 10), false],
    [rule('up_to_mrp'), rule('mrp_only'), false]
  ])('%o after %o is stricter: %s', (next, saved, stricter) =>
    expect(isStricter(next, saved)).toBe(stricter)
  );
});

describe('brand schema and body', () => {
  const problems = (input: object) =>
    brandSchema
      .safeParse({ ...emptyBrand, name: 'Amul', ...input })
      .error?.issues.map(({ path }) => path[0]) ?? [];
  it('asks for the percent only with a limit', () => {
    expect(problems({})).toEqual([]);
    expect(problems({ priceRule: 'max_discount', name: 'A' }).toSorted()).toEqual([
      'maxDiscount',
      'name'
    ]);
    for (const maxDiscount of [0, 91, 2.5]) {
      expect(problems({ priceRule: 'max_discount', maxDiscount })).toEqual(['maxDiscount']);
      expect(problems({ priceRule: 'mrp_only', maxDiscount })).toEqual([]);
    }
    expect(problems({ priceRule: 'max_discount', maxDiscount: 90 })).toEqual([]);
  });
  it('leaves an old percent out when the rule has none', () => {
    const input = brandToInput(brand({ price_rule: 'max_discount', max_discount_percent: 10 }));
    expect(toBrandBody(input).max_discount_percent).toBe(10);
    expect(toBrandBody({ ...input, priceRule: 'mrp_only' })).toEqual({
      name: 'Britannia',
      price_rule: 'mrp_only',
      max_discount_percent: null,
      registered: true,
      status: 'active',
      image_id: null
    });
  });
});
