'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { refreshStock } from '../../shared/api/refresh-stock';

/** POST /inventory/stock/{id}/stop-keeping: takes an empty product off the list of one store. */
export function useStopKeeping() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(
        browserApi().POST('/inventory/stock/{stock_item}/stop-keeping', {
          params: { path: { stock_item: id } }
        })
      ),
    meta: { handlesOwnErrors: true },
    onSuccess: () => void refreshStock(queryClient)
  });
}
