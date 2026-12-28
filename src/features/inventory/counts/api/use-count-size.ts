'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { stockKeys } from '../../shared/api/keys';
import type { CountScope } from '../../types';

export interface CountChoice {
  storeId: string;
  scope: CountScope;
  categoryIds: string[];
  packSizeIds: string[];
}

/** GET /inventory/counts/size: how much work it is, and if somebody counts the same already. */
export function useCountSize(choice: CountChoice, enabled: boolean) {
  return useQuery({
    queryKey: stockKeys.countSize(choice),
    queryFn: async () =>
      (
        await unwrap(
          browserApi().GET('/inventory/counts/size', {
            params: {
              query: {
                store_id: choice.storeId,
                scope: choice.scope,
                'category_ids[]': choice.scope === 'categories' ? choice.categoryIds : undefined,
                'pack_size_ids[]': choice.scope === 'products' ? choice.packSizeIds : undefined
              }
            }
          })
        )
      ).data,
    enabled,
    placeholderData: keepPreviousData,
    // Starting works without the size.
    meta: { handlesOwnErrors: true }
  });
}
