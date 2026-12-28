'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { refreshProducts } from '@/features/products/api/refresh-products';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { priceKeys } from '../../shared/api/keys';

/** POST .../approve: the MRP in the catalog changes for every seller. */
export function useApproveMrpRequest(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      unwrap(
        browserApi().POST('/pricing/mrp-requests/{mrp_request}/approve', {
          params: { path: { mrp_request: id } }
        })
      ),
    // The panel shows its own errors.
    meta: { handlesOwnErrors: true },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: priceKeys.mrpRequests });
      void queryClient.invalidateQueries({ queryKey: priceKeys.prices });
      void refreshProducts(queryClient);
    }
  });
}
