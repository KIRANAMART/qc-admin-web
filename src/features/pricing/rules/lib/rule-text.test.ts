import { describe, expect, it } from 'vitest';
import { priceRule } from '../../test-utils';
import { priceTextInside, ruleWhereInside } from './rule-text';

describe('rule texts inside a sentence', () => {
  it('keeps MRP in capitals', () => {
    expect(priceTextInside({ method: 'off_mrp', percent: 10 })).toBe('10% off MRP');
    expect(priceTextInside({ method: 'off_mrp', percent: 0 })).toBe('at MRP');
    expect(priceTextInside({ method: 'markup', percent: 15 })).toBe('buying cost + 15%');
  });

  it('keeps the capitals of a city', () => {
    expect(ruleWhereInside(priceRule({ scope_type: 'city', scope_name: 'Bengaluru' }))).toBe(
      'Bengaluru'
    );
    expect(ruleWhereInside(priceRule({ scope_type: 'all', scope_name: null }))).toBe('all stores');
  });
});
