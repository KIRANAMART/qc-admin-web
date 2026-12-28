'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { FeeKind, PlaceFees } from '../../types';
import { refreshFees } from './refresh-fees';

/** POST /pricing/fees/remove-own: the place follows its city or the default again. */
export function useRemoveOwnFees(kind: FeeKind) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      place: { scope_type: type, scope_id: id },
      version,
      note
    }: {
      place: PlaceFees;
      version: number;
      note: string | null;
    }) => {
      if (type === 'all' || id === null)
        throw new Error('The default can be changed, not removed.');
      const { data } = await unwrap(
        browserApi().POST('/pricing/fees/remove-own', {
          body: { kind, scope_type: type, scope_id: id, version, note }
        })
      );
      return data;
    },
    meta: { handlesOwnErrors: true },
    onSuccess: () => refreshFees(queryClient)
  });
}
