'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { AuditEntry } from '../types';
import { auditKeys } from './keys';

/**
 * GET /access/audit-log/{id} for the drawer (IAM-W4.2). Shows the row from the list at once
 * when it is there; a shared link loads it from the API. Out of scope = 404 (no leak).
 */
export function useAuditEntry(id: string | null) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: auditKeys.entry(id ?? ''),
    enabled: id !== null,
    queryFn: async () =>
      (
        await unwrap(
          browserApi().GET('/access/audit-log/{auditEntry}', {
            params: { path: { auditEntry: id! } }
          })
        )
      ).data,
    placeholderData: () => {
      for (const [, page] of queryClient.getQueriesData<{ data: AuditEntry[] }>({
        queryKey: ['audit-log', 'list']
      })) {
        const hit = page?.data.find((entry) => entry.id === id);
        if (hit) return hit;
      }
      return undefined;
    }
  });
}
