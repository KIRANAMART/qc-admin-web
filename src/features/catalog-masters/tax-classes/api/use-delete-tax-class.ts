'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { taxClassKeys } from './keys';

/** DELETE /catalog/tax-classes/{id}: only a tax class without products, else 409. */
export function useDeleteTaxClass() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(
        browserApi().DELETE('/catalog/tax-classes/{tax_class}', {
          params: { path: { tax_class: id } }
        })
      ),
    meta: { handlesOwnErrors: true },
    onSettled: () => queryClient.invalidateQueries({ queryKey: taxClassKeys.lists })
  });
}
