'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { refreshPrices } from '../../price-list/api/refresh-prices';

/** DELETE /pricing/rules/{id}: its prices go to the next rule, or stay as set by hand. */
export function useDeleteRule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(
        browserApi().DELETE('/pricing/rules/{price_rule}', { params: { path: { price_rule: id } } })
      ),
    meta: { handlesOwnErrors: true },
    onSettled: () => void refreshPrices(queryClient)
  });
}
