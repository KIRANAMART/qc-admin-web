'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { priceKeys } from '../../shared/api/keys';

/** GET /pricing/fees/places: all cities first, then each city with its stores, and the fees that count there. */
export function useFeePlaces() {
  return useQuery({
    queryKey: priceKeys.feePlaces,
    queryFn: async () => (await unwrap(browserApi().GET('/pricing/fees/places'))).data,
    // The page shows its own error.
    meta: { handlesOwnErrors: true }
  });
}
