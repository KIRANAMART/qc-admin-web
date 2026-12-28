import type { QueryClient } from '@tanstack/react-query';
import { priceKeys } from '../../shared/api/keys';

/** After any change: other places may use these fees too, so all of them are loaded again. */
export const refreshFees = (queryClient: QueryClient) =>
  queryClient.invalidateQueries({ queryKey: priceKeys.fees });
