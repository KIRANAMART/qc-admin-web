'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { components } from '@kiranamart/api-admin';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { Product } from '../types';
import { refreshProducts } from './refresh-products';

type UpdateBody = components['schemas']['UpdateProductRequest'];

/** PATCH /catalog/products/{id}: every field plus the version that was loaded, 409 when it is old. */
export function useUpdateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      product,
      body
    }: {
      product: Pick<Product, 'id' | 'version'>;
      body: Omit<UpdateBody, 'version'>;
    }) =>
      (
        await unwrap(
          browserApi().PATCH('/catalog/products/{product}', {
            params: { path: { product: product.id } },
            body: { ...body, version: product.version }
          })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    onSettled: () => refreshProducts(queryClient)
  });
}
