'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { priceKeys } from '../../shared/api/keys';
import type { FeeKind, PlaceFees } from '../../types';

export interface FeeHistoryParams {
  kind: FeeKind;
  /** Leave it out for all places. */
  scopeType?: PlaceFees['scope_type'];
  scopeId?: string;
  cursor?: string;
}

/** GET /pricing/fees/history: newest first, 50 at a time. */
export function useFeeHistory({ kind, scopeType, scopeId, cursor }: FeeHistoryParams) {
  return useQuery({
    queryKey: priceKeys.feeHistory({ kind, scopeType, scopeId, cursor }),
    queryFn: () =>
      unwrap(
        browserApi().GET('/pricing/fees/history', {
          params: { query: { kind, scope_type: scopeType, scope_id: scopeId, cursor } }
        })
      ),
    placeholderData: keepPreviousData,
    // The panel shows its own error.
    meta: { handlesOwnErrors: true }
  });
}
