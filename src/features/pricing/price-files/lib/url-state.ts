import { parseAsInteger, parseAsString, parseAsStringLiteral } from 'nuqs';

/** The list of files. The filters of the download have the names of the price list. */
export const filesUrlState = {
  page: parseAsInteger.withDefault(1),
  panel: parseAsStringLiteral(['download'] as const),
  /** Code of a store, or "city:<id>". */
  store: parseAsString,
  category: parseAsString,
  brand: parseAsString,
  only: parseAsStringLiteral(['no_price', 'hand'] as const)
};

export const FILE_TABS = ['problems', 'look_again', 'changes'] as const;
export type FileTab = (typeof FILE_TABS)[number];

export const fileUrlState = {
  /** Empty = the first tab that has something. */
  tab: parseAsStringLiteral(FILE_TABS),
  page: parseAsInteger.withDefault(1)
};
