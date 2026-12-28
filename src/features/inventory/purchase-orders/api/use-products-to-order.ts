'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { buyingKeys } from '../../shared/api/buying-keys';
import { fetchProductsToOrder } from './fetch-products-to-order';

export interface ProductsToOrderParams {
  storeId: string;
  supplierId: string;
  search?: string;
  /** Pack sizes that are chosen already. */
  ids?: string[];
}

export function useProductsToOrder(params: ProductsToOrderParams, enabled: boolean) {
  return useQuery({
    queryKey: buyingKeys.productsToOrder(params),
    queryFn: () => fetchProductsToOrder(params),
    enabled,
    placeholderData: keepPreviousData,
    meta: { handlesOwnErrors: true }
  });
}
