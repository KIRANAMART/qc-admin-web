'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { priceKeys } from '../../shared/api/keys';

const POLL_MS = 3000;

/** GET /pricing/rules: all of them, there are few. Asks again while prices still change behind it. */
export function useRuleList() {
  return useQuery({
    queryKey: priceKeys.rules,
    queryFn: async () => (await unwrap(browserApi().GET('/pricing/rules'))).data,
    refetchInterval: ({ state }) =>
      state.data?.some(({ progress }) => progress !== null) ? POLL_MS : false,
    // The page shows its own error.
    meta: { handlesOwnErrors: true }
  });
}
