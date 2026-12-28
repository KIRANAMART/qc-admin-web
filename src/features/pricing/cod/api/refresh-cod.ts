import type { QueryClient } from '@tanstack/react-query';
import { priceKeys } from '../../shared/api/keys';

/** After any change: cities may follow the default, so all of them are loaded again. */
export const refreshCod = (queryClient: QueryClient) =>
  queryClient.invalidateQueries({ queryKey: priceKeys.cod });
