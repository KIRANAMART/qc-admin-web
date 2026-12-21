'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { staffUserKeys } from './keys';

/** Roles for the role filter and the form's role picker (GET /access/roles, IAM-B3). */
export function useRoleOptions() {
  return useQuery({
    queryKey: staffUserKeys.roles,
    queryFn: async () => (await unwrap(browserApi().GET('/access/roles'))).data,
    staleTime: 5 * 60 * 1000
  });
}
