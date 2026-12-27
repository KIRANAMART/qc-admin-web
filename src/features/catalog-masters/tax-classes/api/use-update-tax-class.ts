'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { toTaxClassBody, type TaxClassInput } from '../schemas/tax-class';
import type { TaxClass } from '../types';
import { taxClassKeys } from './keys';

/**
 * PATCH /catalog/tax-classes/{id}: the whole form plus the version that was loaded, 409 when someone else saved
 * first.
 */
export function useUpdateTaxClass() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      taxClass,
      input
    }: {
      taxClass: Pick<TaxClass, 'id' | 'version'>;
      input: TaxClassInput;
    }) =>
      (
        await unwrap(
          browserApi().PATCH('/catalog/tax-classes/{tax_class}', {
            params: { path: { tax_class: taxClass.id } },
            body: { ...toTaxClassBody(input), version: taxClass.version }
          })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    // Also after a refusal: then the list on the screen is old.
    onSettled: () => queryClient.invalidateQueries({ queryKey: taxClassKeys.lists })
  });
}
