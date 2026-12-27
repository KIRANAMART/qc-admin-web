'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { attributeKeys } from './keys';

/** DELETE /catalog/attributes/{id}: only your own without products, else 409. */
export function useDeleteAttribute() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(
        browserApi().DELETE('/catalog/attributes/{attribute}', {
          params: { path: { attribute: id } }
        })
      ),
    meta: { handlesOwnErrors: true },
    onSettled: () => queryClient.invalidateQueries({ queryKey: attributeKeys.lists })
  });
}
