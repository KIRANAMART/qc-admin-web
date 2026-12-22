'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchVendor } from './fetch-vendor';
import { vendorKeys } from './keys';

/**
 * The vendor page, all tabs. Every load of private data writes an audit entry, so it loads once
 * per visit and never by itself; an action on an outdated page answers 409 and loads it again.
 */
export function useVendor(id: string) {
  return useQuery({
    queryKey: vendorKeys.detail(id),
    queryFn: () => fetchVendor(id),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    // Private data: not kept after leaving the page.
    gcTime: 0
  });
}
