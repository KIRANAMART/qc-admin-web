'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { buyingKeys } from '../../shared/api/buying-keys';

/** POST /inventory/suppliers/{supplier}/switch-on. */
export function useSwitchSupplierOn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      (
        await unwrap(
          browserApi().POST('/inventory/suppliers/{supplier}/switch-on', {
            params: { path: { supplier: id } }
          })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: buyingKeys.suppliers })
  });
}
