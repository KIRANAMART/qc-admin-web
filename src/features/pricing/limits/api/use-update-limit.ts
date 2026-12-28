'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { priceKeys } from '../../shared/api/keys';
import type { VendorLimit } from '../../types';

/** PATCH /pricing/vendor-limits/{id}: 409 when someone else saved first. */
export function useUpdateLimit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ limit, percent }: { limit: VendorLimit; percent: number }) =>
      unwrap(
        browserApi().PATCH('/pricing/vendor-limits/{price_limit}', {
          params: { path: { price_limit: limit.id } },
          body: { max_discount_percent: percent, version: limit.version }
        })
      ),
    meta: { handlesOwnErrors: true },
    onSettled: () => queryClient.invalidateQueries({ queryKey: priceKeys.limits })
  });
}
