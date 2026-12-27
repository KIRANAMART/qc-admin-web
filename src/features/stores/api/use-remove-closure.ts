'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { storeKeys } from './keys';

/** DELETE /stores/{id}/closures/{closure}; one that is running ends now. */
export function useRemoveClosure(storeId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (closureId: string) =>
      unwrap(
        browserApi().DELETE('/stores/{store}/closures/{closure}', {
          params: { path: { store: storeId, closure: closureId } }
        })
      ),
    // Also after an error: it may be over, or someone else removed it.
    onSettled: () => queryClient.invalidateQueries({ queryKey: storeKeys.timings(storeId) })
  });
}
