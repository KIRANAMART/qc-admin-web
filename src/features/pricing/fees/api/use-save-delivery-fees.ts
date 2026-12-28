'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { DeliveryFees } from '../../types';
import type { SaveFees } from '../types';
import { refreshFees } from './refresh-fees';

/** PUT /pricing/fees/delivery: 409 when someone else saved first. */
export function useSaveDeliveryFees() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ place, fees, version, note }: SaveFees<DeliveryFees>) =>
      (
        await unwrap(
          browserApi().PUT('/pricing/fees/delivery', {
            body: { scope_type: place.scope_type, scope_id: place.scope_id, version, note, ...fees }
          })
        )
      ).data.delivery,
    meta: { handlesOwnErrors: true },
    onSuccess: () => refreshFees(queryClient)
  });
}
