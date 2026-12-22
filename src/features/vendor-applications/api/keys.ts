import type { StatusTab } from '../lib/url-state';
import type { DeliveryMode } from '../types';

export interface ApplicationListParams {
  tab: StatusTab;
  search: string;
  cityId: string | null;
  deliveryMode: DeliveryMode | null;
  direction: 'asc' | 'desc';
  page: number;
  perPage: number;
}

export const applicationKeys = {
  all: ['vendor-applications'] as const,
  lists: ['vendor-applications', 'list'] as const,
  list: (params: ApplicationListParams) => ['vendor-applications', 'list', params] as const,
  detail: (id: string) => ['vendor-applications', 'detail', id] as const,
  file: (id: string, documentId: string) => ['vendor-applications', 'file', id, documentId] as const
};
