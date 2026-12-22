'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { vendorKeys } from './keys';

/** GET /partners/vendors/{id}/staff: the owner and the people they added, mobiles masked. */
export function useVendorStaff(id: string) {
  return useQuery({
    queryKey: vendorKeys.staff(id),
    queryFn: async () =>
      (
        await unwrap(
          browserApi().GET('/partners/vendors/{vendor}/staff', {
            params: { path: { vendor: id } }
          })
        )
      ).data
  });
}
