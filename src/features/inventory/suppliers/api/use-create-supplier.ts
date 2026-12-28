'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { buyingKeys } from '../../shared/api/buying-keys';
import type { SupplierBody } from '../../types';

/** POST /inventory/suppliers. 409 SUPPLIER_EXISTS brings the supplier that has this GSTIN. */
export function useCreateSupplier() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: SupplierBody) =>
      (await unwrap(browserApi().POST('/inventory/suppliers', { body }))).data,
    meta: { handlesOwnErrors: true },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: buyingKeys.suppliers })
  });
}
