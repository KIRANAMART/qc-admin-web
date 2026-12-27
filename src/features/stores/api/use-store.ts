'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchStore } from './fetch-store';
import { storeKeys } from './keys';

export const STORE_REFRESH_MS = 30_000;

/** The store page. Refreshed every 30 seconds, so a store someone else closed shows as closed. */
export function useStore(id: string, enabled = true) {
  return useQuery({
    queryKey: storeKeys.detail(id),
    queryFn: () => fetchStore(id),
    enabled,
    refetchInterval: STORE_REFRESH_MS
  });
}
