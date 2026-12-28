import type { QueryClient } from '@tanstack/react-query';
import { buyingKeys } from './buying-keys';
import { stockKeys } from './keys';

/** After any change of an order: its lists, what is expected, the supplier and "on order" of low stock. */
export const refreshOrders = (queryClient: QueryClient) =>
  Promise.all(
    [buyingKeys.orders, buyingKeys.receipts, buyingKeys.suppliers, stockKeys.stock].map(
      (queryKey) => queryClient.invalidateQueries({ queryKey })
    )
  );
