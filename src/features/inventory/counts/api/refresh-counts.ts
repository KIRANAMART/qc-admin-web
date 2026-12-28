import type { QueryClient } from '@tanstack/react-query';
import { refreshStock } from '../../shared/api/refresh-stock';
import { stockKeys } from '../../shared/api/keys';

/** After a step of a count: its lines and status, and the stock it may have changed. */
export const refreshCounts = (queryClient: QueryClient) =>
  Promise.all([
    ...[stockKeys.counts, stockKeys.linesOfCounts].map((queryKey) =>
      queryClient.invalidateQueries({ queryKey })
    ),
    refreshStock(queryClient)
  ]);
