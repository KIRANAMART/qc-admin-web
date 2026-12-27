'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { Product } from '../types';
import { refreshProducts } from './refresh-products';

/** POST /catalog/products/{id}/hide. Off sale in every city; prices and stock stay. */
export function useHideProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, version }: Pick<Product, 'id' | 'version'>) =>
      (
        await unwrap(
          browserApi().POST('/catalog/products/{product}/hide', {
            params: { path: { product: id } },
            body: { version }
          })
        )
      ).data,
    // Also after a refusal: then what is on the screen is old.
    onSettled: () => refreshProducts(queryClient)
  });
}
