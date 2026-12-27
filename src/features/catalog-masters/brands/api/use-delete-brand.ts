'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { brandKeys } from './keys';

/** DELETE /catalog/brands/{id}: only without products, else 409. */
export function useDeleteBrand() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(browserApi().DELETE('/catalog/brands/{brand}', { params: { path: { brand: id } } })),
    meta: { handlesOwnErrors: true },
    onSettled: () => queryClient.invalidateQueries({ queryKey: brandKeys.lists })
  });
}
