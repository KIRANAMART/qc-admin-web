'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { refreshStock } from '../../shared/api/refresh-stock';
import type { CreateAdjustmentBody } from '../../types';

/** POST /inventory/adjustments: a small one changes the stock at once, a large one waits for somebody else. */
export function useCreateAdjustment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateAdjustmentBody) =>
      (await unwrap(browserApi().POST('/inventory/adjustments', { body }))).data,
    // The panel shows its own errors.
    meta: { handlesOwnErrors: true },
    onSuccess: () => void refreshStock(queryClient)
  });
}
