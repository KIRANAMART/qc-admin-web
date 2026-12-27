'use client';

import { useQuery } from '@tanstack/react-query';
import { POLL_MS } from '@/features/media/lib/format';
import { fetchProduct } from './fetch-product';
import { productKeys } from './keys';

/** The product page. Asks again every 5 seconds while shop sizes of its images are being made. */
export function useProduct(id: string) {
  return useQuery({
    queryKey: productKeys.detail(id),
    queryFn: () => fetchProduct(id),
    refetchInterval: ({ state }) =>
      state.data?.images.some(({ image }) => image.status === 'processing') ? POLL_MS : false,
    // The page shows its own error.
    meta: { handlesOwnErrors: true }
  });
}
