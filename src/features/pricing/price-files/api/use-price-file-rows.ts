'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { DEFAULT_PAGE_SIZE } from '@/features/catalog-masters/shared/lib/paging';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { priceKeys } from '../../shared/api/keys';
import type { PriceFile } from '../../types';
import type { FileTab } from '../lib/url-state';

/** GET /pricing/price-files/{id}/rows: the lines of one tab, one per store. */
export function usePriceFileRows(
  { id, status }: Pick<PriceFile, 'id' | 'status'>,
  show: FileTab,
  page: number
) {
  return useQuery({
    queryKey: priceKeys.fileRows(id, status, show, page),
    queryFn: () =>
      unwrap(
        browserApi().GET('/pricing/price-files/{price_file}/rows', {
          params: { path: { price_file: id }, query: { show, page, per_page: DEFAULT_PAGE_SIZE } }
        })
      ),
    placeholderData: keepPreviousData,
    // The table shows its own error.
    meta: { handlesOwnErrors: true }
  });
}
