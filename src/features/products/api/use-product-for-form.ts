'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchProduct } from './fetch-product';
import { productKeys } from './keys';

/**
 * The product for the form (edit and "Make a copy"). Never from cache and never loaded again behind
 * the form: it must save the `version` it shows. Null = nothing to load.
 */
export function useProductForForm(id: string | null) {
  return useQuery({
    queryKey: productKeys.form(id ?? ''),
    queryFn: () => fetchProduct(id!),
    enabled: id !== null,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    meta: { handlesOwnErrors: true }
  });
}
