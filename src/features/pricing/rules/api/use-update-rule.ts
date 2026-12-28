'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { refreshPrices } from '../../price-list/api/refresh-prices';
import type { PriceRuleLine, RuleBody } from '../../types';

/** PATCH /pricing/rules/{id}: the whole form plus the version that was loaded; also on and off. */
export function useUpdateRule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      rule,
      body
    }: {
      rule: Pick<PriceRuleLine, 'id' | 'version'>;
      body: RuleBody;
    }) =>
      (
        await unwrap(
          browserApi().PATCH('/pricing/rules/{price_rule}', {
            params: { path: { price_rule: rule.id } },
            body: { ...body, version: rule.version }
          })
        )
      ).data,
    // The dialog shows its own errors.
    meta: { handlesOwnErrors: true },
    // Also after a refusal: then the list on the screen is old.
    onSettled: () => void refreshPrices(queryClient)
  });
}
