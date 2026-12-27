import type { QueryClient } from '@tanstack/react-query';
import { refreshProducts } from '@/features/products/api/refresh-products';
import type { ProductRequest } from '../types';
import { requestKeys } from './keys';

/** Every decision answers with the whole request: show it at once and refresh what it changed. */
export function applyRequest(queryClient: QueryClient, request: ProductRequest) {
  for (const id of [request.id, request.number]) {
    queryClient.setQueryData(requestKeys.detail(id), request);
  }
  void queryClient.invalidateQueries({ queryKey: requestKeys.lists });
  if (request.status === 'approved') void refreshProducts(queryClient);
}
