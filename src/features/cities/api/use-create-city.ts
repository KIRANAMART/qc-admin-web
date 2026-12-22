'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { toCityBody, type CityInput } from '../schemas/city';
import { cityKeys } from './keys';

/** POST /stores/cities. No status is sent: a new city always starts as Coming soon. */
export function useCreateCity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CityInput) =>
      (await unwrap(browserApi().POST('/stores/cities', { body: toCityBody(input) }))).data,
    // The form shows field errors itself and toasts the rest.
    meta: { handlesOwnErrors: true },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: cityKeys.lists })
  });
}
