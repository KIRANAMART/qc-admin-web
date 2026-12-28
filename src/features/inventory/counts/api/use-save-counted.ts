'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { stockKeys } from '../../shared/api/keys';
import type { CountLine } from '../../types';

export interface CountedNumber {
  countId: string;
  lineId: string;
  /** Null = not counted after all. */
  counted: number | null;
  /** When it was typed; only for a number that waited for the network. */
  countedAt?: string;
}

/** PUT /inventory/counts/{id}/lines/{line}: one number. The later one wins, so the answer can differ. */
export function useSaveCounted() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ countId, lineId, counted, countedAt }: CountedNumber) =>
      (
        await unwrap(
          browserApi().PUT('/inventory/counts/{stock_count}/lines/{count_line}', {
            params: { path: { stock_count: countId, count_line: lineId } },
            body: { counted, ...(countedAt ? { counted_at: countedAt } : {}) }
          })
        )
      ).data,
    // The page keeps the number and tries again by itself; without a network React Query would only wait.
    networkMode: 'always',
    meta: { handlesOwnErrors: true },
    onSuccess: (saved) => {
      // Only this line: the list must not move while somebody counts.
      queryClient.setQueriesData<{ data: CountLine[] }>(
        { queryKey: stockKeys.linesOfCounts },
        (old) => old && { ...old, data: old.data.map((one) => (one.id === saved.id ? saved : one)) }
      );
      void queryClient.invalidateQueries({ queryKey: stockKeys.counts });
    }
  });
}
