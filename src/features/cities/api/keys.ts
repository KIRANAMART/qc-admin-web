import type { CitySort } from '../lib/url-state';
import type { CityStatus } from '../types';

export interface CityListParams {
  search: string;
  status: CityStatus | null;
  sort: CitySort;
  direction: 'asc' | 'desc';
  page: number;
  perPage: number;
}

export const cityKeys = {
  all: ['cities'] as const,
  lists: ['cities', 'list'] as const,
  list: (params: CityListParams) => ['cities', 'list', params] as const,
  detail: (id: string) => ['cities', 'detail', id] as const
};
