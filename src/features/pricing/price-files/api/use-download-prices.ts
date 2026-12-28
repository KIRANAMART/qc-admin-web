'use client';

import { useMutation } from '@tanstack/react-query';
import { todayInIst } from '@/features/audit-log/lib/url-state';
import { openLink } from '@/features/catalog-import/lib/open-link';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { DownloadFilters } from '../types';
import { downloadQuery } from './download-query';

/** GET /pricing/prices/download: a CSV that can be changed and uploaded again. */
export const useDownloadPrices = () =>
  useMutation({
    mutationFn: async (filters: DownloadFilters) => {
      const csv = await unwrap(
        browserApi().GET('/pricing/prices/download', {
          params: { query: downloadQuery(filters) },
          parseAs: 'blob'
        })
      );
      const url = URL.createObjectURL(csv as unknown as Blob);
      openLink(url, `prices-${todayInIst()}.csv`);
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    },
    // The panel shows its own error.
    meta: { handlesOwnErrors: true }
  });
