'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { staffUserKeys } from './keys';

/** GET /access/users/{id}. 404 means "not found or outside your scope" (same answer for both). */
export function useStaffUser(id: string) {
  return useQuery({
    queryKey: staffUserKeys.detail(id),
    queryFn: async () =>
      (
        await unwrap(
          browserApi().GET('/access/users/{staffUser}', { params: { path: { staffUser: id } } })
        )
      ).data
  });
}
