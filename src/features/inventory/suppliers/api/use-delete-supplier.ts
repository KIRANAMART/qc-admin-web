'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { buyingKeys } from '../../shared/api/buying-keys';

/** DELETE /inventory/suppliers/{supplier}: only one that never had an order. Also refreshed when it fails: somebody may have ordered. */
export function useDeleteSupplier() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(
        browserApi().DELETE('/inventory/suppliers/{supplier}', {
          params: { path: { supplier: id } }
        })
      ),
    meta: { handlesOwnErrors: true },
    onSettled: () => void queryClient.invalidateQueries({ queryKey: buyingKeys.suppliers })
  });
}
