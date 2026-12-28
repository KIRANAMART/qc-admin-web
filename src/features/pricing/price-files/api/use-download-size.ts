'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { priceKeys } from '../../shared/api/keys';
import type { DownloadFilters } from '../types';
import { downloadQuery } from './download-query';

/** GET /pricing/prices/download-size: how many rows the file would have. */
export function useDownloadSize(filters: DownloadFilters, enabled: boolean) {
  return useQuery({
    queryKey: priceKeys.downloadSize(filters),
    enabled,
    queryFn: async () =>
      (
        await unwrap(
          browserApi().GET('/pricing/prices/download-size', {
            params: { query: downloadQuery(filters) }
          })
        )
      ).data,
    placeholderData: keepPreviousData,
    // The panel shows its own error.
    meta: { handlesOwnErrors: true }
  });
}
