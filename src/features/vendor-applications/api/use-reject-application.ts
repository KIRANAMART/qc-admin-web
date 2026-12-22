'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { toRejection, type RejectApplicationInput } from '../schemas/reject-application';
import type { VendorApplication } from '../types';
import { applyApplication } from './apply-application';

/** POST .../reject: final for this application. */
export function useRejectApplication({ id, submit_count }: VendorApplication) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: RejectApplicationInput) =>
      (
        await unwrap(
          browserApi().POST('/partners/applications/{vendorApplication}/reject', {
            params: { path: { vendorApplication: id } },
            body: { submit_count, ...toRejection(input) }
          })
        )
      ).data,
    // The dialog shows its own errors.
    meta: { handlesOwnErrors: true },
    onSuccess: (application) => applyApplication(queryClient, application)
  });
}
