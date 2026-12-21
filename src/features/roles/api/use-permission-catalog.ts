'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { PermissionModule } from '../types';
import { roleKeys } from './keys';

/** GET /access/permissions: matrix rows (R1 modules) with their actions and sub-modules. */
export function usePermissionCatalog() {
  return useQuery({
    queryKey: roleKeys.catalog,
    queryFn: async (): Promise<PermissionModule[]> =>
      (await unwrap(browserApi().GET('/access/permissions'))).data,
    // Changes only with a deploy.
    staleTime: Infinity
  });
}
