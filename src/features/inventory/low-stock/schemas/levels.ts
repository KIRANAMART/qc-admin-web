import { LEVEL_PROBLEM, readPieces } from '../../shared/schemas/pieces';
import type { SetLevelsBody, StockItem } from '../../types';

/** The backend takes this many levels at once. */
export const MAX_LEVELS = 100;

/** What was typed, with the product as it was at that moment. Kept while the pages are turned. */
export type TypedLevels = ReadonlyMap<string, { item: StockItem; text: string }>;

/** By id of the stock item. Empty fields are not in the map, so they are no problem. */
export const levelProblems = (typed: TypedLevels): Record<string, string> =>
  Object.fromEntries(
    [...typed].flatMap(([id, { text }]) =>
      readPieces(text) === null ? [[id, LEVEL_PROBLEM] as const] : []
    )
  );

export const toLevelsBody = (storeId: string, typed: TypedLevels): SetLevelsBody => ({
  store_id: storeId,
  levels: [...typed.values()].map(({ item, text }) => ({
    stock_item_id: item.id,
    reorder_level: readPieces(text),
    version: item.level_version
  }))
});
