import type { QueryClient } from '@tanstack/react-query';
import { priceKeys } from '../../shared/api/keys';

/** After any change: the number of vendors on the default moves with every own rate. */
export const refreshCommission = (queryClient: QueryClient) =>
  queryClient.invalidateQueries({ queryKey: priceKeys.commission });
