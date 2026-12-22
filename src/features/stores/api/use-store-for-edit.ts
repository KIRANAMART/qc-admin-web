'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchStore } from './fetch-store';
import { storeKeys } from './keys';

/**
 * The store for the edit form. Never from cache and never refetched behind the form: the form
 * must save the `version` it shows.
 */
export function useStoreForEdit(id: string) {
  return useQuery({
    queryKey: storeKeys.edit(id),
    queryFn: () => fetchStore(id),
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false
  });
}
