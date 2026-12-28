import type { QueryClient } from '@tanstack/react-query';
import { stockKeys } from './keys';

/** After any change of pieces or levels: the lists, the movements and the adjustments. */
export const refreshStock = (queryClient: QueryClient) =>
  Promise.all(
    [stockKeys.stock, stockKeys.adjustments].map((queryKey) =>
      queryClient.invalidateQueries({ queryKey })
    )
  );
