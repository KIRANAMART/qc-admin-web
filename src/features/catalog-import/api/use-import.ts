'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { isWorking } from '../lib/file-status';
import { fileKeys } from './keys';

/** Slow enough for the limit of 120 calls a minute, also with a few tabs open. */
const POLL_MS = 3000;

/** GET /catalog/imports/{id or number}. Asks again while it is being checked or imported. */
export function useImport(id: string) {
  return useQuery({
    queryKey: fileKeys.import(id),
    queryFn: async () =>
      (
        await unwrap(
          browserApi().GET('/catalog/imports/{import}', { params: { path: { import: id } } })
        )
      ).data,
    // A colleague may have gone on with it.
    staleTime: 0,
    refetchInterval: ({ state }) => (state.data && isWorking(state.data) ? POLL_MS : false),
    // The page shows its own error.
    meta: { handlesOwnErrors: true }
  });
}
