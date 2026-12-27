'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { ProductBody } from '../types';
import { refreshProducts } from './refresh-products';

/** POST /catalog/products: the product with its pack sizes, answers and images, all or nothing. */
export function useCreateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: ProductBody) =>
      (await unwrap(browserApi().POST('/catalog/products', { body }))).data,
    // The form shows field errors itself and toasts the rest.
    meta: { handlesOwnErrors: true },
    onSuccess: () => refreshProducts(queryClient)
  });
}
