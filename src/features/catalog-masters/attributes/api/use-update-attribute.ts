'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { toAttributeBody, type AttributeInput } from '../schemas/attribute';
import type { Attribute } from '../types';
import { attributeKeys } from './keys';

/**
 * PATCH /catalog/attributes/{id}: the whole form plus the version that was loaded, 409 when someone else saved
 * first.
 */
export function useUpdateAttribute() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      attribute,
      input
    }: {
      attribute: Pick<Attribute, 'id' | 'version'>;
      input: AttributeInput;
    }) =>
      (
        await unwrap(
          browserApi().PATCH('/catalog/attributes/{attribute}', {
            params: { path: { attribute: attribute.id } },
            body: { ...toAttributeBody(input), version: attribute.version }
          })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    // Also after a refusal: then the list on the screen is old.
    onSettled: () => queryClient.invalidateQueries({ queryKey: attributeKeys.lists })
  });
}
