import { newPurchaseOrderHref } from '../../shared/lib/paths';
import type { LowStockLine } from '../../types';

export type Selection = ReadonlyMap<string, LowStockLine>;

/** The new purchase order for what is ticked, or why it can't be made: an order goes to one store. */
export function orderOf(selected: Selection): { href: string } | { problem: string } {
  const lines = [...selected.values()];
  const stores = new Map(lines.map(({ stock_item: { store } }) => [store.code, store.name]));
  const [code] = stores.keys();
  if (stores.size > 1) {
    return {
      problem: `Choose products of one store only. Now: ${new Intl.ListFormat('en').format(stores.values())}.`
    };
  }
  return {
    href: newPurchaseOrderHref(
      code ?? '',
      lines.flatMap(({ stock_item: { pack_size: size } }) => (size ? [size.id] : []))
    )
  };
}
