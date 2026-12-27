import type { Brand, PriceRule } from '../types';

export const PRICE_RULES = [
  'up_to_mrp',
  'mrp_only',
  'max_discount'
] as const satisfies readonly PriceRule[];

type Rule = Pick<Brand, 'price_rule' | 'max_discount_percent'>;

/** "Up to MRP", "MRP only", "Discount up to 10%". */
export function priceRuleLabel({ price_rule: rule, max_discount_percent: percent }: Rule): string {
  switch (rule) {
    case 'up_to_mrp':
      return 'Up to MRP';
    case 'mrp_only':
      return 'MRP only';
    case 'max_discount':
      return `Discount up to ${percent ?? 0}%`;
  }
}

/** The biggest discount a rule allows, in percent. */
function mostDiscount({ price_rule: rule, max_discount_percent: percent }: Rule): number {
  if (rule === 'up_to_mrp') return 100;
  return rule === 'mrp_only' ? 0 : (percent ?? 0);
}

/** True when prices that are fine today can break the new rule. */
export const isStricter = (next: Rule, saved: Rule) => mostDiscount(next) < mostDiscount(saved);
