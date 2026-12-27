'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { toTaxClassBody, type TaxClassInput } from '../schemas/tax-class';
import { taxClassKeys } from './keys';

/** POST /catalog/tax-classes. */
export function useCreateTaxClass() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: TaxClassInput) =>
      (await unwrap(browserApi().POST('/catalog/tax-classes', { body: toTaxClassBody(input) })))
        .data,
    // The form shows field errors itself and toasts the rest.
    meta: { handlesOwnErrors: true },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: taxClassKeys.lists })
  });
}
