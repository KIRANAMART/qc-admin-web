'use client';

import { skipToken, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { priceKeys } from '../../shared/api/keys';
import type { PriceRuleLine } from '../../types';

/** GET /pricing/rules/{id}/removal: where its prices go when it is deleted. */
export function useRuleRemoval(rule: PriceRuleLine | null) {
  return useQuery({
    queryKey: priceKeys.removal(rule?.id ?? '', rule?.version ?? 0),
    queryFn:
      rule === null
        ? skipToken
        : async () =>
            (
              await unwrap(
                browserApi().GET('/pricing/rules/{price_rule}/removal', {
                  params: { path: { price_rule: rule.id } }
                })
              )
            ).data,
    staleTime: 0,
    meta: { handlesOwnErrors: true }
  });
}
