'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { storeKeys } from './keys';
import { STORE_REFRESH_MS } from './use-store';

/** GET /stores/{id}/timings: the hours, the closures, and what they mean right now. */
export function useStoreTimings(id: string, enabled: boolean) {
  return useQuery({
    queryKey: storeKeys.timings(id),
    queryFn: async () =>
      (
        await unwrap(
          browserApi().GET('/stores/{store}/timings', { params: { path: { store: id } } })
        )
      ).data,
    enabled,
    refetchInterval: STORE_REFRESH_MS
  });
}
