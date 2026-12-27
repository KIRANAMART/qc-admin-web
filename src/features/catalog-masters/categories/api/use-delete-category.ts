'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { categoryKeys } from './keys';

/** DELETE /catalog/categories/{id}: only an empty one, else 409. */
export function useDeleteCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(
        browserApi().DELETE('/catalog/categories/{category}', {
          params: { path: { category: id } }
        })
      ),
    meta: { handlesOwnErrors: true },
    onSettled: () => queryClient.invalidateQueries({ queryKey: categoryKeys.list })
  });
}
