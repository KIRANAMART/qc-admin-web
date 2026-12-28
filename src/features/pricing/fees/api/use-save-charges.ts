'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { ExtraCharges } from '../../types';
import type { SaveFees } from '../types';
import { refreshFees } from './refresh-fees';

/** PUT /pricing/fees/charges: the amounts are sent also when a fee is off, they are kept for later. */
export function useSaveCharges() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ place, fees, version, note }: SaveFees<ExtraCharges>) =>
      (
        await unwrap(
          browserApi().PUT('/pricing/fees/charges', {
            body: { scope_type: place.scope_type, scope_id: place.scope_id, version, note, ...fees }
          })
        )
      ).data.charges,
    meta: { handlesOwnErrors: true },
    onSuccess: () => refreshFees(queryClient)
  });
}
