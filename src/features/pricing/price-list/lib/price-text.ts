import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { formatPaise } from '@/features/products/lib/money';
import type { StorePrice } from '../../types';

export type SetByTone = 'outline' | 'info' | 'warning';

/** Who sets the price, and what stands below it. */
export function setBy({
  set_by: by,
  by_rule: rule,
  price_paise: price
}: Pick<StorePrice, 'set_by' | 'by_rule' | 'price_paise'>): {
  label: string;
  tone: SetByTone;
  hint: string;
} {
  if (price === null) return { label: 'No price', tone: 'warning', hint: 'No rule fits' };
  if (by === 'brand') return { label: 'Brand', tone: 'outline', hint: 'Sold at MRP only' };
  if (by === 'rule') return { label: 'Rule', tone: 'outline', hint: rule?.rule_name ?? '' };
  return {
    label: 'By hand',
    tone: 'info',
    hint: rule ? `Rule gives ${formatPaise(rule.price_paise)}` : 'No rule fits'
  };
}

/** Same rule as the backend: more than half up or down, mostly a missing digit. */
export const isUnusual = (oldPaise: number | null, newPaise: number) =>
  oldPaise !== null && Math.abs(newPaise - oldPaise) * 2 > oldPaise;

/** "₹4.00 above cost", "₹1.00 below cost". */
export function costText(pricePaise: number | null, costPaise: number | null): string | null {
  if (pricePaise === null || costPaise === null) return null;
  const more = pricePaise - costPaise;
  if (more === 0) return 'Same as the cost';
  return `${formatPaise(Math.abs(more))} ${more > 0 ? 'above' : 'below'} cost`;
}

/** What one price does in several stores: "Changes 4 of 5 stores: 3 go down, 1 goes up." */
export function changesText(stores: Pick<StorePrice, 'price_paise' | 'store'>[], paise: number) {
  const same = stores.filter((one) => one.price_paise === paise);
  const first = stores.filter((one) => one.price_paise === null).length;
  const down = stores.filter((one) => one.price_paise !== null && one.price_paise > paise).length;
  const up = stores.length - same.length - first - down;
  const parts = [
    down > 0 && `${down} ${down === 1 ? 'goes' : 'go'} down`,
    up > 0 && `${up} ${up === 1 ? 'goes' : 'go'} up`,
    first > 0 && `${first} ${first === 1 ? 'gets its' : 'get their'} first price`
  ].filter((part) => part !== false);
  const changed = stores.length - same.length;
  if (changed === 0) return `All ${stores.length} stores have this price already.`;
  const already =
    same.length === 1
      ? ` ${same[0]!.store.name} already has ${formatPaise(paise)}.`
      : same.length > 1
        ? ` ${countOf(same.length, 'store')} already have ${formatPaise(paise)}.`
        : '';
  return `Changes ${changed} of ${countOf(stores.length, 'store')}: ${parts.join(', ')}.${already}`;
}

/** "That is 90% less than now." */
export function moveText(oldPaise: number, newPaise: number) {
  const percent = Math.round((Math.abs(newPaise - oldPaise) / oldPaise) * 100);
  return `${percent}% ${newPaise < oldPaise ? 'less' : 'more'} than now`;
}
