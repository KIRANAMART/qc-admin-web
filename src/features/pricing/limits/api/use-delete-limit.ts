'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { priceKeys } from '../../shared/api/keys';

/** DELETE /pricing/vendor-limits/{id}: the category follows the next limit above it. */
export function useDeleteLimit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(
        browserApi().DELETE('/pricing/vendor-limits/{price_limit}', {
          params: { path: { price_limit: id } }
        })
      ),
    onSettled: () => queryClient.invalidateQueries({ queryKey: priceKeys.limits })
  });
}
