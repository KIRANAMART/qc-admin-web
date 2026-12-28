import { describe, expect, it } from 'vitest';
import { answerOf, cancelOrder, newId } from './coupon-orders';

describe('test orders with a coupon (KAN-451)', () => {
  it('finds the answer between the notes of the console', () => {
    expect(answerOf('Writing to directory /x is not allowed.\nanswer:6500\n')).toBe('6500');
    expect(answerOf('answer:COUPON_USED_UP')).toBe('COUPON_USED_UP');
    expect(() => answerOf('Error: no database')).toThrow('Error: no database');
  });

  it('lets nothing but plain values into the command', () => {
    expect(() => cancelOrder(`x"); exit(`)).toThrow("can't be a value");
  });

  it('makes ids like the backend', () => {
    expect(newId()).toMatch(/^0[0-9a-hjkmnp-tv-z]{25}$/);
    expect(newId()).not.toBe(newId());
  });
});
