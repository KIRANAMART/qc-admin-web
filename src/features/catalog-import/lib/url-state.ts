import { parseAsInteger, parseAsString, parseAsStringLiteral } from 'nuqs';
import { PRODUCT_STATUSES } from '@/features/products/lib/format';

/** The page with all files. The filters of the export have the names of the products list. */
export const filesUrlState = {
  page: parseAsInteger.withDefault(1),
  panel: parseAsStringLiteral(['export'] as const),
  category: parseAsString,
  brand: parseAsString,
  status: parseAsStringLiteral(PRODUCT_STATUSES)
};

/** Tabs of a checked import -> `show` of the backend. */
export const IMPORT_TABS = ['problems', 'changes', 'drafts', 'new'] as const;
export type ImportTab = (typeof IMPORT_TABS)[number];
export const TAB_SHOWS = {
  problems: 'left_out',
  changes: 'changed',
  drafts: 'drafts',
  new: 'new'
} as const satisfies Record<ImportTab, string>;

export const importUrlState = {
  /** Empty = the first tab that has something. */
  tab: parseAsStringLiteral(IMPORT_TABS),
  page: parseAsInteger.withDefault(1)
};
