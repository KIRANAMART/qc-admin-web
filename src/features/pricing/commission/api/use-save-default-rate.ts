'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { RateBody } from '../types';
import { refreshCommission } from './refresh-commission';

/** PUT /pricing/commission/default: every vendor on the default gets an SMS and an email. */
export function useSaveDefaultRate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: RateBody) =>
      (await unwrap(browserApi().PUT('/pricing/commission/default', { body }))).data,
    meta: { handlesOwnErrors: true },
    onSuccess: () => refreshCommission(queryClient)
  });
}
