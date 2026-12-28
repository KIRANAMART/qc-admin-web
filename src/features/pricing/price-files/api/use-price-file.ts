'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { priceKeys } from '../../shared/api/keys';
import { isWorking } from '../lib/file-state';

/** Slow enough for the limit of 120 calls a minute, also with a few tabs open. */
const POLL_MS = 3000;

/** GET /pricing/price-files/{id or number}. Asks again while it is checked or saved. */
export function usePriceFile(id: string) {
  return useQuery({
    queryKey: priceKeys.file(id),
    queryFn: async () =>
      (
        await unwrap(
          browserApi().GET('/pricing/price-files/{price_file}', {
            params: { path: { price_file: id } }
          })
        )
      ).data,
    // A colleague may have gone on with it.
    staleTime: 0,
    refetchInterval: ({ state }) => (state.data && isWorking(state.data) ? POLL_MS : false),
    // The page shows its own error.
    meta: { handlesOwnErrors: true }
  });
}
