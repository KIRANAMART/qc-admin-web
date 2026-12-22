'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { applicationKeys } from './keys';

/**
 * GET /partners/applications/{id}. Every load writes an audit entry, so it loads once per visit and
 * never by itself; if someone else decides meanwhile, the next action answers 409.
 */
export function useVendorApplication(id: string) {
  return useQuery({
    queryKey: applicationKeys.detail(id),
    queryFn: async () =>
      (
        await unwrap(
          browserApi().GET('/partners/applications/{vendorApplication}', {
            params: { path: { vendorApplication: id } }
          })
        )
      ).data,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    // Private data: not kept after leaving the page.
    gcTime: 0
  });
}
