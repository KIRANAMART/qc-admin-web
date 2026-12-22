import type { StoreSort } from '../lib/url-state';
import type { StoreStatus, StoreType } from '../types';

export interface StoreListParams {
  search: string;
  cityId: string | null;
  type: StoreType | null;
  status: StoreStatus | null;
  sort: StoreSort;
  direction: 'asc' | 'desc';
  page: number;
  perPage: number;
}

export const storeKeys = {
  all: ['stores'] as const,
  lists: ['stores', 'list'] as const,
  list: (params: StoreListParams) => ['stores', 'list', params] as const,
  /** Everything about one store except the edit form. */
  store: (id: string) => ['stores', 'store', id] as const,
  detail: (id: string) => ['stores', 'store', id, 'detail'] as const,
  timings: (id: string) => ['stores', 'store', id, 'timings'] as const,
  serviceArea: (id: string) => ['stores', 'store', id, 'service-area'] as const,
  edit: (id: string) => ['stores', 'edit', id] as const
};
