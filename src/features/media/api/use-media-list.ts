'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { MEDIA_PAGE_SIZE } from '../lib/url-state';
import { POLL_MS } from '../lib/format';
import { mediaKeys, type MediaListParams } from './keys';

/** GET /catalog/media: one page, newest first. Asks again while shop sizes are being made. */
export function useMediaList(params: MediaListParams) {
  return useQuery({
    queryKey: mediaKeys.list(params),
    queryFn: () =>
      unwrap(
        browserApi().GET('/catalog/media', {
          params: {
            query: {
              search: params.search.trim() || undefined,
              show: params.show === 'all' ? undefined : params.show,
              page: params.page,
              per_page: MEDIA_PAGE_SIZE
            }
          }
        })
      ),
    placeholderData: keepPreviousData,
    refetchInterval: ({ state }) =>
      state.data?.data.some(({ status }) => status === 'processing') ? POLL_MS : false
  });
}
