'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { Product } from '../types';
import { refreshProducts } from './refresh-products';

/** POST /catalog/products/{id}/activate. Draft or hidden to active; 409 with `missing` while something is not filled in. */
export function useActivateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, version }: Pick<Product, 'id' | 'version'>) =>
      (
        await unwrap(
          browserApi().POST('/catalog/products/{product}/activate', {
            params: { path: { product: id } },
            body: { version }
          })
        )
      ).data,
    // Also after a refusal: then what is on the screen is old.
    onSettled: () => refreshProducts(queryClient)
  });
}
