import type { VendorSort } from '../lib/url-state';
import type { DeliveryMode, VendorStatus } from '../types';

export interface VendorListParams {
  search: string;
  cityId: string | null;
  deliveryMode: DeliveryMode | null;
  status: VendorStatus | null;
  sort: VendorSort;
  direction: 'asc' | 'desc';
  page: number;
  perPage: number;
}

export const vendorKeys = {
  all: ['vendors'] as const,
  lists: ['vendors', 'list'] as const,
  list: (params: VendorListParams) => ['vendors', 'list', params] as const,
  detail: (id: string) => ['vendors', 'detail', id] as const,
  edit: (id: string) => ['vendors', 'edit', id] as const,
  locations: (id: string) => ['vendors', 'locations', id] as const,
  staff: (id: string) => ['vendors', 'staff', id] as const
};
