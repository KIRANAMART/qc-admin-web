import { countOf } from '@/features/catalog-masters/shared/lib/format';
import type { PriceRuleLine, Rounding, RuleBody, RulePreview, RuleTarget } from '../../types';

export const ROUNDINGS: Record<Rounding, string> = {
  nearest: 'To the nearest rupee',
  down: 'Down to the rupee',
  up: 'Up to the rupee',
  nine: 'Nearest price ending in 9',
  none: 'No rounding'
};

export const TARGETS: Record<RuleTarget, string> = {
  all: 'All products',
  category: 'A category',
  brand: 'A brand'
};

/** "Snacks and biscuits", and what kind of thing that is. */
export const ruleFor = ({ applies_to: target, target_name: name }: PriceRuleLine) =>
  target === 'all'
    ? { name: TARGETS.all, kind: 'Everything without a closer rule' }
    : {
        name: name ?? (target === 'brand' ? 'Deleted brand' : 'Deleted category'),
        kind: target === 'brand' ? 'Brand' : 'Category'
      };

export const ruleWhere = ({ scope_type: scope, scope_name: name }: PriceRuleLine) =>
  scope === 'all' ? 'All stores' : (name ?? (scope === 'city' ? 'Deleted city' : 'Deleted store'));

/** Inside a sentence: "all stores", "Bengaluru". Names keep their capitals. */
export const ruleWhereInside = (rule: PriceRuleLine) =>
  rule.scope_type === 'all' ? 'all stores' : ruleWhere(rule);

/** "Buying cost + 12.5%", "5% off MRP", "At MRP". */
export function priceText({ method, percent }: Pick<RuleBody, 'method' | 'percent'>) {
  if (method === 'markup') return percent === 0 ? 'Buying cost' : `Buying cost + ${percent}%`;
  return percent === 0 ? 'At MRP' : `${percent}% off MRP`;
}

/** The same inside a sentence: "10% off MRP", "buying cost + 15%". MRP stays as it is. */
export const priceTextInside = (rule: Parameters<typeof priceText>[0]) =>
  priceText(rule).replace(/^[AB]/, (first) => first.toLowerCase());

/** At MRP there is nothing to round. */
export const roundingText = ({ method, percent, rounding }: PriceRuleLine) =>
  method === 'off_mrp' && percent === 0 ? 'Not needed' : ROUNDINGS[rounding];

/** "Snacks and biscuits, Bengaluru": what the questions call a rule. */
export const ruleTitle = (rule: PriceRuleLine) => `${ruleFor(rule).name}, ${ruleWhere(rule)}`;

export const changedPrices = ({ go_up: up, go_down: down, first_prices: first }: RulePreview) =>
  up + down + first;

const prices = (n: number) => countOf(n, 'price');
const go = (n: number) => (n === 1 ? 'goes' : 'go');
const stay = (n: number) => (n === 1 ? 'stays' : 'stay');

/** The lines of "What changes", only those with something in them. */
export function previewLines(preview: RulePreview): string[] {
  const { go_up: up, go_down: down, first_prices: first, set_by_hand: hand } = preview;
  const same = preview.prices - changedPrices(preview);
  return [
    (down > 0 || up > 0) &&
      `${[down > 0 && `${down.toLocaleString('en-IN')} ${go(down)} down`, up > 0 && `${up.toLocaleString('en-IN')} ${go(up)} up`].filter(Boolean).join(', ')}. New orders pay the new price at once.`,
    first > 0 && `${prices(first)} ${first === 1 ? 'is' : 'are'} new: these products had no price.`,
    same > 0 && `${prices(same)} ${stay(same)} the same.`,
    hand > 0 &&
      `${prices(hand)} set by hand ${stay(hand)} as ${hand === 1 ? 'it is' : 'they are'}.`,
    preview.without_cost > 0 &&
      `${prices(preview.without_cost)} without a buying cost: sold at MRP until it is known.`,
    preview.below_cost > 0 && `${prices(preview.below_cost)} would be below the buying cost.`
  ].filter((line) => line !== false);
}

/** What happens to the prices a rule gives up, by switching it off or deleting it. */
export function givenUpText(preview: RulePreview): string {
  const { prices: count, followed_by: next, without_rule: left } = preview;
  if (count === 0) return 'It sets no price now, so nothing changes.';
  const changed = changedPrices(preview);
  if (left === count) {
    return `No other rule fits its ${prices(count)}. They stay as they are and count as set by hand, so nothing goes off sale.`;
  }
  const names = next.length > 0 ? next.join(', ') : 'the next rule that fits';
  return `Its ${prices(count)} then follow ${names}. ${changed === 0 ? 'No price changes now.' : `${prices(changed)} ${changed === 1 ? 'changes' : 'change'} now.`}${left > 0 ? ` ${prices(left)} without another rule ${stay(left)} and ${left === 1 ? 'counts' : 'count'} as set by hand.` : ''}`;
}
