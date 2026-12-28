import { z } from 'zod';
import type { CountChoice } from '../api/use-count-size';
import type { StockPackSize } from '../../types';

/** One count can have this many chosen products (backend). */
export const MAX_CHOSEN = 200;
const MAX_CATEGORIES = 50;

export interface ChosenProduct {
  id: string;
  packSize: StockPackSize;
}

export const startSchema = z
  .object({
    scope: z.enum(['store', 'categories', 'products']),
    categories: z.array(z.object({ id: z.string(), name: z.string() })),
    products: z.array(z.custom<ChosenProduct>())
  })
  .superRefine(({ scope, categories, products }, context) => {
    const problem = (path: string, message: string) =>
      context.addIssue({ code: 'custom', path: [path], message });
    if (scope === 'categories') {
      if (categories.length === 0) problem('categories', 'Choose at least one category');
      if (categories.length > MAX_CATEGORIES) {
        problem('categories', `Choose at most ${MAX_CATEGORIES} categories`);
      }
    }
    if (scope === 'products') {
      if (products.length === 0) problem('products', 'Choose at least one product');
      if (products.length > MAX_CHOSEN) {
        problem('products', `Choose at most ${MAX_CHOSEN} products`);
      }
    }
  });

export type StartInput = z.infer<typeof startSchema>;

export const toChoice = (
  storeId: string,
  { scope, categories, products }: StartInput
): CountChoice => ({
  storeId,
  scope,
  categoryIds: scope === 'categories' ? categories.map(({ id }) => id) : [],
  packSizeIds: scope === 'products' ? products.map(({ id }) => id) : []
});

/** Nothing is chosen yet, so there is no size to ask for. */
export const isChosen = ({ scope, categoryIds, packSizeIds }: CountChoice) =>
  scope === 'store' || categoryIds.length > 0 || packSizeIds.length > 0;
