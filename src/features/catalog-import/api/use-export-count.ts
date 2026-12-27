'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { ExportBody } from '../types';
import { fileKeys } from './keys';

/** GET /catalog/exports/count: how much an export would have. */
export function useExportCount(filters: ExportBody, enabled: boolean) {
  return useQuery({
    queryKey: fileKeys.exportCount(filters),
    enabled,
    queryFn: async () =>
      (
        await unwrap(
          browserApi().GET('/catalog/exports/count', {
            params: {
              query: {
                category_id: filters.category_id ?? undefined,
                brand_id: filters.brand_id ?? undefined,
                status: filters.status ?? undefined
              }
            }
          })
        )
      ).data,
    placeholderData: keepPreviousData,
    // The panel shows its own error.
    meta: { handlesOwnErrors: true }
  });
}
