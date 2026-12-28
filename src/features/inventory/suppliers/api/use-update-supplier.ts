'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { buyingKeys } from '../../shared/api/buying-keys';
import type { SupplierUpdate } from '../../types';

/** PUT /inventory/suppliers/{supplier}: the whole form, with the version that was loaded. */
export function useUpdateSupplier() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body: SupplierUpdate }) =>
      (
        await unwrap(
          browserApi().PUT('/inventory/suppliers/{supplier}', {
            params: { path: { supplier: id } },
            body
          })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: buyingKeys.suppliers })
  });
}
