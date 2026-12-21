'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { auditKeys, type AuditListParams } from './keys';

export const AUDIT_PAGE_SIZE = 50;

/** GET /access/audit-log: one cursor page, newest first; filters live in the URL (IAM-W4.1). */
export function useAuditLog(params: AuditListParams, enabled = true) {
  return useQuery({
    queryKey: auditKeys.list(params),
    enabled,
    queryFn: () =>
      unwrap(
        browserApi().GET('/access/audit-log', {
          params: {
            query: {
              actor_id: params.actor ?? undefined,
              module: params.module ?? undefined,
              action: params.action ?? undefined,
              subject_id: params.record.trim() || undefined,
              from: params.from,
              to: params.to,
              cursor: params.cursor ?? undefined,
              per_page: AUDIT_PAGE_SIZE
            }
          }
        })
      ),
    // Keep the old page on screen (dimmed) while the next one loads.
    placeholderData: keepPreviousData
  });
}
