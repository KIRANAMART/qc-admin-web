'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { toCityBody, type CityInput } from '../schemas/city';
import type { City } from '../types';
import { cityKeys } from './keys';

/**
 * PATCH /stores/cities/{id}: all form fields, the status and the version that was loaded.
 * 409 when someone else changed the city, no store is ready, or the code got locked.
 */
export function useUpdateCity(city: Pick<City, 'id' | 'version'>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CityInput) =>
      (
        await unwrap(
          browserApi().PATCH('/stores/cities/{city}', {
            params: { path: { city: city.id } },
            body: { ...toCityBody(input), status: input.status, version: city.version }
          })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: cityKeys.lists })
  });
}
