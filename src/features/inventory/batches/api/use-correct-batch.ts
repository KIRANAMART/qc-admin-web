'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { stockKeys } from '../../shared/api/keys';
import type { CorrectBatchBody } from '../../types';

/** PATCH /inventory/batches/{id}: date and number. The pieces on hand stay, but can go off sale or come back. */
export function useCorrectBatch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body: CorrectBatchBody }) =>
      (
        await unwrap(
          browserApi().PATCH('/inventory/batches/{stock_batch}', {
            params: { path: { stock_batch: id } },
            body
          })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: stockKeys.stock })
  });
}
