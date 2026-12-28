'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { priceKeys } from '../../shared/api/keys';

/** POST /pricing/vendor-limits: one for each category. */
export function useCreateLimit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ categoryId, percent }: { categoryId: string; percent: number }) =>
      unwrap(
        browserApi().POST('/pricing/vendor-limits', {
          body: { category_id: categoryId, max_discount_percent: percent }
        })
      ),
    meta: { handlesOwnErrors: true },
    onSettled: () => queryClient.invalidateQueries({ queryKey: priceKeys.limits })
  });
}
