'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { ClosureBody } from '../schemas/closure';
import type { StoreClosure } from '../types';
import { storeKeys } from './keys';

/** PATCH /stores/{id}/closures/{closure} with the version that was loaded. */
export function useUpdateClosure(storeId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ closure, body }: { closure: StoreClosure; body: ClosureBody }) =>
      unwrap(
        browserApi().PATCH('/stores/{store}/closures/{closure}', {
          params: { path: { store: storeId, closure: closure.id } },
          body: { ...body, version: closure.version }
        })
      ),
    // The dialog shows its own errors.
    meta: { handlesOwnErrors: true },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: storeKeys.timings(storeId) })
  });
}
