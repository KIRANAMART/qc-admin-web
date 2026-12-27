import { parseAsInteger, parseAsString, parseAsStringLiteral } from 'nuqs';
import { pagedUrlState } from '../../shared/lib/paging';

export const TAX_PATH = '/dashboard/catalog/tax';

export const TAX_SORTS = ['name', 'hsn_code'] as const;
export type TaxSort = (typeof TAX_SORTS)[number];

/** `class` value of the empty panel. */
export const NEW = 'new';

/** The open panel is in the URL too, so one tax class can be shared. */
export const taxUrlState = {
  ...pagedUrlState,
  rate: parseAsInteger,
  sort: parseAsStringLiteral(TAX_SORTS).withDefault('name'),
  class: parseAsString
};

export const taxClassHref = (id: string) => `${TAX_PATH}?class=${encodeURIComponent(id)}`;
