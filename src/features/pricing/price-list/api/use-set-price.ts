'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { PackSizePrices, SetPriceBody } from '../../types';
import { refreshPrices } from './refresh-prices';

/** PUT /pricing/prices/{pack_size}: by hand, in one store or several, all or nothing. */
export function useSetPrice(packSizeId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: SetPriceBody) =>
      (
        await unwrap(
          browserApi().PUT('/pricing/prices/{pack_size}', {
            params: { path: { pack_size: packSizeId } },
            body
          })
        )
      ).data as unknown as PackSizePrices,
    // The panel shows its own errors.
    meta: { handlesOwnErrors: true },
    onSuccess: () => void refreshPrices(queryClient)
  });
}
