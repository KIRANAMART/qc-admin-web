'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { toRequestedChanges, type RequestChangesInput } from '../schemas/request-changes';
import type { VendorApplication } from '../types';
import { applyApplication } from './apply-application';

/** POST .../request-changes: back to the vendor, with a reason per item. */
export function useRequestChanges({ id, submit_count }: VendorApplication) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: RequestChangesInput) =>
      (
        await unwrap(
          browserApi().POST('/partners/applications/{vendorApplication}/request-changes', {
            params: { path: { vendorApplication: id } },
            body: { submit_count, changes: toRequestedChanges(input) }
          })
        )
      ).data,
    // The dialog shows its own errors.
    meta: { handlesOwnErrors: true },
    onSuccess: (application) => applyApplication(queryClient, application)
  });
}
