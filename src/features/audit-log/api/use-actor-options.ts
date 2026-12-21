'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { auditKeys } from './keys';

/**
 * Actor filter choices: staff users inside your scope (GET /access/users, first 100 by name).
 * Only fetched when you may list staff users; "System" is always offered.
 */
export function useActorOptions(enabled: boolean) {
  return useQuery({
    queryKey: auditKeys.actors,
    enabled,
    staleTime: 5 * 60 * 1000,
    queryFn: async () =>
      (
        await unwrap(browserApi().GET('/access/users', { params: { query: { per_page: 100 } } }))
      ).data.map((user) => ({ value: user.id, label: user.name }))
  });
}
