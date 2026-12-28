'use client';

import { skipToken, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { priceKeys } from '../../shared/api/keys';
import type { PackSizePrices } from '../../types';

/** GET /pricing/prices/{pack_size}: its price in every store the admin may see. */
export function usePackSizePrices(id: string | null) {
  return useQuery({
    queryKey: priceKeys.packSize(id ?? ''),
    queryFn:
      id === null
        ? skipToken
        : async () =>
            (
              await unwrap(
                browserApi().GET('/pricing/prices/{pack_size}', {
                  params: { path: { pack_size: id } }
                })
              )
            ).data as unknown as PackSizePrices,
    staleTime: 0,
    // The panel shows its own error.
    meta: { handlesOwnErrors: true }
  });
}
