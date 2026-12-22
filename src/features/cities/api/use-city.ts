'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { cityKeys } from './keys';

/**
 * GET /stores/cities/{id} for the edit form. 404 means "not found or outside your scope".
 * Never from cache and never refetched behind the form: the form must save the `version` it shows.
 */
export function useCity(id: string) {
  return useQuery({
    queryKey: cityKeys.detail(id),
    queryFn: async () =>
      (await unwrap(browserApi().GET('/stores/cities/{city}', { params: { path: { city: id } } })))
        .data,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false
  });
}
