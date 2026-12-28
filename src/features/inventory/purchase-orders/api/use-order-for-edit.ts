'use client';

import { useQuery } from '@tanstack/react-query';
import { buyingKeys } from '../../shared/api/buying-keys';
import { fetchOrder } from './fetch-order';

/** The draft a form starts with: never from cache and never refetched behind the form. */
export function useOrderForEdit(id: string) {
  return useQuery({
    queryKey: buyingKeys.orderForEdit(id),
    queryFn: () => fetchOrder(id),
    gcTime: 0,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    meta: { handlesOwnErrors: true }
  });
}
