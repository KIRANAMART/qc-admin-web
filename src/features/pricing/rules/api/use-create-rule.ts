'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { refreshPrices } from '../../price-list/api/refresh-prices';
import type { RuleBody } from '../../types';

/** POST /pricing/rules: sets prices at once, more than 500 in the background. */
export function useCreateRule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: RuleBody) =>
      (await unwrap(browserApi().POST('/pricing/rules', { body }))).data,
    // The dialog shows its own errors.
    meta: { handlesOwnErrors: true },
    onSuccess: () => void refreshPrices(queryClient)
  });
}
