'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { PriceStore } from '../../types';
import { priceKeys } from './keys';

/** Most stores one request may return. */
const PER_PAGE = 100;

/** GET /stores: every store the admin may see, A to Z. Each has its own prices. */
export function usePriceStores(enabled = true) {
  return useQuery({
    queryKey: priceKeys.stores,
    queryFn: async (): Promise<PriceStore[]> => {
      const page = (number: number) =>
        unwrap(
          browserApi().GET('/stores', {
            params: { query: { sort: 'name', per_page: PER_PAGE, page: number } }
          })
        );
      const first = await page(1);
      const others = Array.from(
        { length: Math.max(0, Math.ceil(first.meta.total / PER_PAGE) - 1) },
        (_, i) => page(i + 2)
      );
      return [first, ...(await Promise.all(others))].flatMap(({ data }) => data);
    },
    enabled,
    // The pages show their own error.
    meta: { handlesOwnErrors: true }
  });
}
