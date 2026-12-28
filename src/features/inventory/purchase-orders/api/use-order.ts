'use client';

import { useQuery } from '@tanstack/react-query';
import { buyingKeys } from '../../shared/api/buying-keys';
import { fetchOrder } from './fetch-order';

export function useOrder(id: string, enabled = true) {
  return useQuery({
    queryKey: buyingKeys.order(id),
    queryFn: () => fetchOrder(id),
    enabled,
    meta: { handlesOwnErrors: true }
  });
}
