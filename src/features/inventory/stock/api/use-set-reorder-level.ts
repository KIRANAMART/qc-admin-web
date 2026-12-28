'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { refreshStock } from '../../shared/api/refresh-stock';
import type { SetLevelBody } from '../../types';

/** PUT /inventory/stock/{id}/reorder-level: in one store, or in all stores of its city. */
export function useSetReorderLevel() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: SetLevelBody }) =>
      unwrap(
        browserApi().PUT('/inventory/stock/{stock_item}/reorder-level', {
          params: { path: { stock_item: id } },
          body
        })
      ),
    meta: { handlesOwnErrors: true },
    onSuccess: () => void refreshStock(queryClient)
  });
}
