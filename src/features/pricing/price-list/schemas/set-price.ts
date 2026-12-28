import { z } from 'zod';
import { formatPaise, toRupees } from '@/features/products/lib/money';
import { optionalRupees, readRupees, WRONG_AMOUNT } from '../../shared/schemas/rupees';
import type { PackSize, SetPriceBody, StorePrice } from '../../types';

export const NOTE_MAX = 200;

export const WHERE = ['this', 'city', 'choose'] as const;
export type Where = (typeof WHERE)[number];

/** What stands in the boxes: rupees as text. */
export interface SetPriceInput {
  price: string;
  cost: string;
  where: Where;
  /** Ids, only for "Choose stores". */
  stores: string[];
  note: string;
}

type Size = Pick<PackSize, 'mrp_paise' | 'price_rule' | 'max_discount_percent' | 'loose'> & {
  product: Pick<PackSize['product'], 'brand'>;
};
type Now = Pick<StorePrice, 'price_paise' | 'cost_paise' | 'lowest_price_paise'>;

export const isMrpOnly = (size: Pick<PackSize, 'price_rule'>) => size.price_rule === 'mrp_only';

/** Why a price is not allowed; the same words as the backend. Null = it is fine. */
export function priceProblem(size: Size, now: Now, paise: number): string | null {
  const { mrp_paise: mrp } = size;
  if (mrp !== null && paise > mrp) {
    return size.loose
      ? `More than the highest price of ${formatPaise(mrp)}.`
      : `More than the MRP of ${formatPaise(mrp)}. Nobody may sell above MRP.`;
  }
  const { lowest_price_paise: lowest } = now;
  if (lowest !== null && paise < lowest) {
    const who = size.product.brand ?? 'The brand';
    return size.max_discount_percent === null
      ? `The lowest price is ${formatPaise(lowest)}.`
      : `${who} allows at most ${size.max_discount_percent}% off. The lowest price is ${formatPaise(lowest)}.`;
  }
  return null;
}

/** Checked while typing, and again by the backend. */
export const setPriceSchema = (size: Size, now: Now) =>
  z
    .object({
      price: z.string(),
      cost: optionalRupees(),
      where: z.enum(WHERE),
      stores: z.array(z.string()),
      note: z.string().trim().max(NOTE_MAX, `Use up to ${NOTE_MAX} letters`)
    })
    .superRefine((input, check) => {
      if (input.where === 'choose' && input.stores.length === 0) {
        check.addIssue({ code: 'custom', path: ['stores'], message: 'Choose at least one store' });
      }
      if (isMrpOnly(size)) return;
      const paise = readRupees(input.price);
      if (paise === null) {
        // Only the buying cost, for a product that has no price yet.
        const onlyCost = input.price.trim() === '' && now.price_paise === null && input.cost.trim();
        if (!onlyCost) check.addIssue({ code: 'custom', path: ['price'], message: WRONG_AMOUNT });
        return;
      }
      const problem = priceProblem(size, now, paise);
      if (problem) check.addIssue({ code: 'custom', path: ['price'], message: problem });
    });

export const toSetPriceInput = (size: Size, now: Now): SetPriceInput => ({
  price: isMrpOnly(size) ? textOf(size.mrp_paise) : textOf(now.price_paise),
  cost: textOf(now.cost_paise),
  where: 'this',
  stores: [],
  note: ''
});

const textOf = (paise: number | null) => (paise === null ? '' : toRupees(paise));

/** The other stores that get the same. */
export function alsoStores(
  { where, stores: chosen }: Pick<SetPriceInput, 'where' | 'stores'>,
  here: StorePrice,
  all: StorePrice[]
): StorePrice[] {
  const others = all.filter(({ store }) => store.id !== here.store.id);
  if (where === 'this') return [];
  return where === 'city'
    ? others.filter(({ store }) => store.city === here.store.city)
    : others.filter(({ store }) => chosen.includes(store.id));
}

/**
 * Rupees become paise here. A price that wasn't touched is left out, so saving only the buying cost
 * doesn't turn the price of a rule into one set by hand.
 */
export function toSetPriceBody(
  input: SetPriceInput,
  { size, here, all }: { size: Size; here: StorePrice; all: StorePrice[] }
): SetPriceBody {
  const price = isMrpOnly(size) ? null : readRupees(input.price);
  const cost = readRupees(input.cost);
  const also = alsoStores(input, here, all).map(({ store }) => store.id);
  return {
    store_id: here.store.id,
    version: here.version,
    ...(also.length > 0 && { also_store_ids: also }),
    ...(price !== null &&
      (price !== here.price_paise || also.length > 0) && { price_paise: price }),
    ...(cost !== here.cost_paise && { cost_paise: cost }),
    ...(input.note.trim() && { note: input.note.trim() })
  };
}
