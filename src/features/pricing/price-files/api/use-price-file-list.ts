'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { DEFAULT_PAGE_SIZE } from '@/features/catalog-masters/shared/lib/paging';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { priceKeys } from '../../shared/api/keys';
import { isWorking } from '../lib/file-state';

const POLL_MS = 5000;

/** GET /pricing/price-files: the files of everybody. Asks again while one is being worked on. */
export function usePriceFileList(page: number) {
  return useQuery({
    queryKey: priceKeys.fileList(page),
    queryFn: () =>
      unwrap(
        browserApi().GET('/pricing/price-files', {
          params: { query: { page, per_page: DEFAULT_PAGE_SIZE } }
        })
      ),
    placeholderData: keepPreviousData,
    // A colleague may have gone on with it.
    staleTime: 0,
    refetchInterval: ({ state }) => (state.data?.data.some(isWorking) ? POLL_MS : false),
    // The page shows its own error.
    meta: { handlesOwnErrors: true }
  });
}
