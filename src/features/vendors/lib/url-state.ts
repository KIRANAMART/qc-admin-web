import { parseAsInteger, parseAsString, parseAsStringLiteral } from 'nuqs';
import { DELIVERY_MODES } from '@/features/vendor-applications/lib/labels';
import { VENDOR_STATUSES } from './labels';

export const VENDOR_SORTS = ['name', 'locations', 'joined'] as const;
export type VendorSort = (typeof VENDOR_SORTS)[number];

export const DEFAULT_PAGE_SIZE = 20;
export const PAGE_SIZES = [10, 20, 50];

/** Everything the list shows is in the URL. */
export const vendorUrlState = {
  q: parseAsString.withDefault(''),
  city: parseAsString,
  mode: parseAsStringLiteral(DELIVERY_MODES),
  status: parseAsStringLiteral(VENDOR_STATUSES),
  sort: parseAsStringLiteral(VENDOR_SORTS).withDefault('name'),
  dir: parseAsStringLiteral(['asc', 'desc'] as const).withDefault('asc'),
  page: parseAsInteger.withDefault(1),
  size: parseAsInteger.withDefault(DEFAULT_PAGE_SIZE)
};
