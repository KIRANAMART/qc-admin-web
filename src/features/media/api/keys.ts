import type { MediaShow } from '../lib/url-state';

export interface MediaListParams {
  search: string;
  show: MediaShow;
  page: number;
}

export const mediaKeys = {
  all: ['catalog', 'media'] as const,
  list: (params: MediaListParams) => ['catalog', 'media', 'list', params] as const,
  library: (search: string) => ['catalog', 'media', 'library', search] as const,
  detail: (id: string) => ['catalog', 'media', 'detail', id] as const
};
