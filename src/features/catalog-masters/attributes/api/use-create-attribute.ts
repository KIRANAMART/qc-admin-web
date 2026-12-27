'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { toAttributeBody, type AttributeInput } from '../schemas/attribute';
import { attributeKeys } from './keys';

/** POST /catalog/attributes. */
export function useCreateAttribute() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: AttributeInput) =>
      (await unwrap(browserApi().POST('/catalog/attributes', { body: toAttributeBody(input) })))
        .data,
    // The form shows field errors itself and toasts the rest.
    meta: { handlesOwnErrors: true },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: attributeKeys.lists })
  });
}
