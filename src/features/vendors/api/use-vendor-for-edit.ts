'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchVendor } from './fetch-vendor';
import { vendorKeys } from './keys';

/**
 * The vendor for the edit form. Never from cache and never refetched behind the form: the form
 * must save the `version` it shows.
 */
export function useVendorForEdit(id: string) {
  return useQuery({
    queryKey: vendorKeys.edit(id),
    queryFn: () => fetchVendor(id),
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false
  });
}
