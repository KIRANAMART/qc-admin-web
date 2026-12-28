'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { priceKeys } from '../../shared/api/keys';

/** GET /pricing/cod: the default first, then every city with what counts there. */
export function useCodSettings() {
  return useQuery({
    queryKey: priceKeys.codSettings,
    queryFn: async () => (await unwrap(browserApi().GET('/pricing/cod'))).data,
    // The page shows its own error.
    meta: { handlesOwnErrors: true }
  });
}
