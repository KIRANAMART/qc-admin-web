'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { storeKeys } from './keys';

/** GET /stores/{id}/service-area: the saved area and its neighbours. */
export function useStoreServiceArea(id: string, enabled: boolean) {
  return useQuery({
    queryKey: storeKeys.serviceArea(id),
    queryFn: async () =>
      (
        await unwrap(
          browserApi().GET('/stores/{store}/service-area', { params: { path: { store: id } } })
        )
      ).data,
    enabled
  });
}
