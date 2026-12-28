import type { SetPriceBody, StorePrice } from '../../types';

export interface UndoSteps {
  /** These followed a rule before. */
  backToRule: string[];
  /** These had a price by hand; one request for each old price. */
  setAgain: SetPriceBody[];
}

/**
 * How to take a new price back. Null when it can't be done exactly: a store without a price before
 * has nothing to go back to, and a changed buying cost may have moved the price of a rule.
 */
export function undoSteps(before: StorePrice[], after: StorePrice[]): UndoSteps | null {
  const versions = new Map(after.map(({ store, version }) => [store.id, version]));
  const byPrice = new Map<number, StorePrice[]>();
  const backToRule: string[] = [];
  for (const old of before) {
    if (old.price_paise === null) return null;
    if (old.set_by === 'hand') {
      byPrice.set(old.price_paise, [...(byPrice.get(old.price_paise) ?? []), old]);
    } else backToRule.push(old.store.id);
  }
  return {
    backToRule,
    setAgain: [...byPrice].map(([price, stores]) => ({
      store_id: stores[0]!.store.id,
      also_store_ids: stores.slice(1).map(({ store }) => store.id),
      version: versions.get(stores[0]!.store.id) ?? 0,
      price_paise: price,
      confirm_unusual: true
    }))
  };
}
