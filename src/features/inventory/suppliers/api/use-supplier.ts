'use client';

import { useQuery } from '@tanstack/react-query';
import { buyingKeys } from '../../shared/api/buying-keys';
import { fetchSupplier } from './fetch-supplier';

export function useSupplier(id: string | null) {
  return useQuery({
    queryKey: buyingKeys.supplier(id ?? ''),
    queryFn: () => fetchSupplier(id!),
    enabled: id !== null,
    meta: { handlesOwnErrors: true }
  });
}
