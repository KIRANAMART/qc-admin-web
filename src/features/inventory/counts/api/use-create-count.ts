'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { stockKeys } from '../../shared/api/keys';
import type { CountChoiceBody } from '../../types';

/** POST /inventory/counts: the store can start counting at once. */
export function useCreateCount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: CountChoiceBody) =>
      (await unwrap(browserApi().POST('/inventory/counts', { body }))).data,
    meta: { handlesOwnErrors: true },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: stockKeys.counts })
  });
}
