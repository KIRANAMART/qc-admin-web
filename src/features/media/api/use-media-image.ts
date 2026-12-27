'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { POLL_MS } from '../lib/format';
import { mediaKeys } from './keys';

/**
 * GET /catalog/media/{id}: one picture with its uses and a link to the original. The link ends after
 * 5 minutes, so every opening asks again.
 */
export function useMediaImage(id: string) {
  return useQuery({
    queryKey: mediaKeys.detail(id),
    queryFn: async () =>
      (
        await unwrap(
          browserApi().GET('/catalog/media/{image}', { params: { path: { image: id } } })
        )
      ).data,
    refetchOnMount: 'always',
    refetchOnWindowFocus: false,
    refetchInterval: ({ state }) => (state.data?.status === 'processing' ? POLL_MS : false),
    // The panel and the crop dialog show what went wrong.
    meta: { handlesOwnErrors: true }
  });
}
