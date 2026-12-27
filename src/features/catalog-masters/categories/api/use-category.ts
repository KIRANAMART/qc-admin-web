'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { categoryKeys } from './keys';

/**
 * GET /catalog/categories/{id} for the edit form. Never from cache and never refetched behind the
 * form: the form must save the `version` it shows.
 */
export function useCategory(id: string) {
  return useQuery({
    queryKey: categoryKeys.detail(id),
    queryFn: async () =>
      (
        await unwrap(
          browserApi().GET('/catalog/categories/{category}', { params: { path: { category: id } } })
        )
      ).data,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false
  });
}
