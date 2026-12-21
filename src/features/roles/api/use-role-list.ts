'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { roleKeys } from './keys';

/** GET /access/roles: the whole (short) list; search and the type filter run in the browser. */
export function useRoleList() {
  return useQuery({
    queryKey: roleKeys.list,
    queryFn: async () => (await unwrap(browserApi().GET('/access/roles'))).data
  });
}
