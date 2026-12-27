'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { mediaKeys } from './keys';

const PER_PAGE = 24;

/** GET /catalog/media for the picker of the product form: 24 at a time, "Show more" adds the next. */
export function useLibrary(search: string) {
  return useInfiniteQuery({
    queryKey: mediaKeys.library(search),
    queryFn: ({ pageParam }) =>
      unwrap(
        browserApi().GET('/catalog/media', {
          params: {
            query: { search: search.trim() || undefined, page: pageParam, per_page: PER_PAGE }
          }
        })
      ),
    initialPageParam: 1,
    getNextPageParam: ({ meta }) =>
      meta.current_page < meta.last_page ? meta.current_page + 1 : undefined,
    // The dialog shows its own error.
    meta: { handlesOwnErrors: true }
  });
}
