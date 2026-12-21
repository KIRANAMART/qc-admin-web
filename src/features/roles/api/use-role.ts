'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { roleKeys } from './keys';

/** GET /access/roles/{id} with its permission codes. Pass null to skip (new role). */
export function useRole(id: string | null) {
  return useQuery({
    queryKey: roleKeys.detail(id ?? ''),
    enabled: id !== null,
    queryFn: async () =>
      (await unwrap(browserApi().GET('/access/roles/{role}', { params: { path: { role: id! } } })))
        .data
  });
}
