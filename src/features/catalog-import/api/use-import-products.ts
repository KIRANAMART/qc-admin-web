'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { DEFAULT_PAGE_SIZE } from '@/features/catalog-masters/shared/lib/paging';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { TAB_SHOWS, type ImportTab } from '../lib/url-state';
import type { ImportJob } from '../types';
import { fileKeys } from './keys';

/** GET /catalog/imports/{id}/products: what happens, or happened, with the products of one tab. */
export function useImportProducts(
  { id, status }: Pick<ImportJob, 'id' | 'status'>,
  tab: ImportTab,
  page: number
) {
  const show = TAB_SHOWS[tab];
  return useQuery({
    queryKey: fileKeys.importProductsPage(id, status, show, page),
    queryFn: () =>
      unwrap(
        browserApi().GET('/catalog/imports/{import}/products', {
          params: { path: { import: id }, query: { show, page, per_page: DEFAULT_PAGE_SIZE } }
        })
      ),
    placeholderData: keepPreviousData,
    // The table shows its own error.
    meta: { handlesOwnErrors: true }
  });
}
