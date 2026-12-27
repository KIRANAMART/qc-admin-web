import type { CatalogStatus } from '../../shared/types';
import type { BrandSort, Registered } from '../lib/url-state';

export interface BrandListParams {
  search: string;
  status: CatalogStatus | null;
  registered: Registered | null;
  sort: BrandSort;
  direction: 'asc' | 'desc';
  page: number;
  perPage: number;
}

export const brandKeys = {
  lists: ['catalog', 'brands', 'list'] as const,
  list: (params: BrandListParams) => ['catalog', 'brands', 'list', params] as const,
  detail: (id: string) => ['catalog', 'brands', 'detail', id] as const
};
