'use client';

import { useMutation } from '@tanstack/react-query';
import { ApiError } from '@/lib/api/api-error';
import type { FoundPlace, MapPoint } from '../types';

async function searchAddress({ query, near }: { query: string; near: MapPoint | null }) {
  const params = new URLSearchParams({ q: query });
  if (near) {
    params.set('lat', String(near.latitude));
    params.set('lng', String(near.longitude));
  }
  let response: Response;
  try {
    response = await fetch(`/api/maps/address-search?${params}`);
  } catch {
    throw new ApiError(0);
  }
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) throw ApiError.fromResponse(response, body);
  return (body as { data: FoundPlace[] }).data;
}

/** One search per press of the button (a mutation: nothing runs or repeats by itself). */
export const useAddressSearch = () =>
  // The search box shows the errors.
  useMutation({ mutationFn: searchAddress, meta: { handlesOwnErrors: true } });
