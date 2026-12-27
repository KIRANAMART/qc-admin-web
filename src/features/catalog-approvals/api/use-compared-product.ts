'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchProduct } from '@/features/products/api/fetch-product';
import { productKeys } from '@/features/products/api/keys';

/** The catalog product beside the request, by id or number. Null = nothing to compare with. */
export function useComparedProduct(id: string | null) {
  return useQuery({
    queryKey: productKeys.detail(id ?? ''),
    queryFn: () => fetchProduct(id!),
    enabled: id !== null,
    // The page shows its own error.
    meta: { handlesOwnErrors: true }
  });
}
