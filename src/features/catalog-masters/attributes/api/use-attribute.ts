'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { attributeKeys } from './keys';

/**
 * GET /catalog/attributes/{id} for the panel. Never from cache and never refetched behind the form: the form
 * must save the `version` it shows.
 */
export function useAttribute(id: string) {
  return useQuery({
    queryKey: attributeKeys.detail(id),
    queryFn: async () =>
      (
        await unwrap(
          browserApi().GET('/catalog/attributes/{attribute}', {
            params: { path: { attribute: id } }
          })
        )
      ).data,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false
  });
}
