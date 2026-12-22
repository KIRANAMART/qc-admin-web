'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { VendorApplication } from '../types';
import { applyApplication } from './apply-application';

/** POST .../approve: creates the vendor and its owner exactly once, a second call answers 409. */
export function useApproveApplication({ id, submit_count }: VendorApplication) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () =>
      (
        await unwrap(
          browserApi().POST('/partners/applications/{vendorApplication}/approve', {
            params: { path: { vendorApplication: id } },
            body: { submit_count }
          })
        )
      ).data,
    // The dialog shows its own errors.
    meta: { handlesOwnErrors: true },
    onSuccess: (application) => applyApplication(queryClient, application)
  });
}
