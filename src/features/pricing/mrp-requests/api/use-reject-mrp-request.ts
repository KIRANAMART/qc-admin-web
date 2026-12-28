'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { priceKeys } from '../../shared/api/keys';
import type { MrpRejectBody } from '../../types';

/** POST .../reject: the vendor sees the reason and the message. */
export function useRejectMrpRequest(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: MrpRejectBody) =>
      unwrap(
        browserApi().POST('/pricing/mrp-requests/{mrp_request}/reject', {
          params: { path: { mrp_request: id } },
          body
        })
      ),
    // The panel shows its own errors.
    meta: { handlesOwnErrors: true },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: priceKeys.mrpRequests })
  });
}
