'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { priceKeys } from '../../shared/api/keys';

/** GET /pricing/commission: the rate of every vendor without an own one. */
export function useDefaultRate() {
  return useQuery({
    queryKey: priceKeys.defaultRate,
    queryFn: async () => (await unwrap(browserApi().GET('/pricing/commission'))).data,
    // The page shows its own error.
    meta: { handlesOwnErrors: true }
  });
}
