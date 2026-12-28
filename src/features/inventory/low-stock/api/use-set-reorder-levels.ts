'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { refreshStock } from '../../shared/api/refresh-stock';
import type { SetLevelsBody } from '../../types';

/** PUT /inventory/stock/reorder-levels: many at once, all of them or none. */
export function useSetReorderLevels() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: SetLevelsBody) =>
      (await unwrap(browserApi().PUT('/inventory/stock/reorder-levels', { body }))).data,
    meta: { handlesOwnErrors: true },
    onSuccess: () => void refreshStock(queryClient)
  });
}
