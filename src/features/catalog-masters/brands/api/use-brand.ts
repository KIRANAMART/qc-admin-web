'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { brandKeys } from './keys';

/**
 * GET /catalog/brands/{id} for the edit form. Never from cache and never refetched behind the form:
 * the form must save the `version` it shows.
 */
export function useBrand(id: string) {
  return useQuery({
    queryKey: brandKeys.detail(id),
    queryFn: async () =>
      (
        await unwrap(
          browserApi().GET('/catalog/brands/{brand}', { params: { path: { brand: id } } })
        )
      ).data,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false
  });
}
