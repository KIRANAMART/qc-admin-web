import type { QueryClient } from '@tanstack/react-query';
import { priceKeys } from '../../shared/api/keys';

/** After any change: the numbers on the tabs move too. */
export const refreshCoupons = (queryClient: QueryClient) =>
  queryClient.invalidateQueries({ queryKey: priceKeys.coupons });
