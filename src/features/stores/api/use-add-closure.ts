'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { ClosureBody } from '../schemas/closure';
import { storeKeys } from './keys';

/** POST /stores/{id}/closures. 409 CLOSURE_LIMIT_REACHED at 50 planned ones. */
export function useAddClosure(storeId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ClosureBody) =>
      unwrap(
        browserApi().POST('/stores/{store}/closures', {
          params: { path: { store: storeId } },
          body
        })
      ),
    // The dialog shows its own errors.
    meta: { handlesOwnErrors: true },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: storeKeys.timings(storeId) })
  });
}
