'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { refreshProducts } from './refresh-products';

/** DELETE /catalog/products/{id}: only a draft, else 409. */
export function useDeleteProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(
        browserApi().DELETE('/catalog/products/{product}', { params: { path: { product: id } } })
      ),
    // The dialog shows why it was refused.
    meta: { handlesOwnErrors: true },
    onSettled: () => refreshProducts(queryClient)
  });
}
