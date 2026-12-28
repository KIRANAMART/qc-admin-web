import type { QueryClient } from '@tanstack/react-query';
import { priceKeys } from '../../shared/api/keys';

/** After any change of a price: the lists, the history, and how many prices a rule sets. */
export const refreshPrices = (queryClient: QueryClient) =>
  Promise.all(
    [priceKeys.prices, priceKeys.rules].map((queryKey) =>
      queryClient.invalidateQueries({ queryKey })
    )
  );
