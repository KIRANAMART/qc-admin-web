import type { TaxSort } from '../lib/url-state';

export interface TaxClassListParams {
  search: string;
  rate: number | null;
  sort: TaxSort;
  direction: 'asc' | 'desc';
  page: number;
  perPage: number;
}

export const taxClassKeys = {
  lists: ['catalog', 'tax-classes', 'list'] as const,
  list: (params: TaxClassListParams) => ['catalog', 'tax-classes', 'list', params] as const,
  detail: (id: string) => ['catalog', 'tax-classes', 'detail', id] as const
};
