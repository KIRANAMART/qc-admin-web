'use client';

import { useQuery } from '@tanstack/react-query';
import { buyingKeys } from '../../shared/api/buying-keys';
import { fetchSupplier } from './fetch-supplier';

/**
 * The supplier a form starts with. Never from cache and never refetched behind the form: the form
 * must save the `version` it shows.
 */
export function useSupplierForEdit(id: string) {
  return useQuery({
    queryKey: buyingKeys.supplierForEdit(id),
    queryFn: () => fetchSupplier(id),
    gcTime: 0,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    meta: { handlesOwnErrors: true }
  });
}
