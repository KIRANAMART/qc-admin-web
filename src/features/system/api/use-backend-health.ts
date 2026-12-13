'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';

export const backendHealthKey = ['system', 'backend-health'] as const;

/** GET /admin/v1/health through the typed client. Re-checks every 30 s while the page is open. */
export function useBackendHealth() {
  return useQuery({
    queryKey: backendHealthKey,
    queryFn: () => unwrap(browserApi().GET('/health')),
    refetchInterval: 30 * 1000,
    staleTime: 15 * 1000
  });
}
