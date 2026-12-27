import type { MatchFilter, RequestTab } from '../lib/url-state';

export interface RequestListParams {
  tab: RequestTab;
  search: string;
  categoryId: string | null;
  match: MatchFilter | null;
  direction: 'asc' | 'desc';
  page: number;
  perPage: number;
}

export const requestKeys = {
  lists: ['catalog', 'product-requests', 'list'] as const,
  list: (params: RequestListParams) => ['catalog', 'product-requests', 'list', params] as const,
  /** Id or number, as in the address of the page. */
  detail: (id: string) => ['catalog', 'product-requests', 'detail', id] as const
};
