'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { toVendorBody, type VendorInput } from '../schemas/vendor';
import type { Vendor } from '../types';
import { applyVendor } from './apply-vendor';

/**
 * PATCH /partners/vendors/{id}: all form fields and the version that was loaded.
 * 409 VENDOR_VERSION_CONFLICT when someone else saved first.
 */
export function useUpdateVendor({ id, version }: Pick<Vendor, 'id' | 'version'>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: VendorInput) =>
      (
        await unwrap(
          browserApi().PATCH('/partners/vendors/{vendor}', {
            params: { path: { vendor: id } },
            body: { ...toVendorBody(input), version }
          })
        )
      ).data,
    // The form shows its own errors.
    meta: { handlesOwnErrors: true },
    onSuccess: (vendor) => applyVendor(queryClient, vendor)
  });
}
