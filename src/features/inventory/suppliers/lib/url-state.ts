import { parseAsString, parseAsStringLiteral } from 'nuqs';
import { pagedUrlState } from '@/features/catalog-masters/shared/lib/paging';

const { q, page, size } = pagedUrlState;

export const SUPPLIER_TABS = ['active', 'switched_off', 'all'] as const;

export const suppliersUrlState = {
  q,
  page,
  size,
  status: parseAsStringLiteral(SUPPLIER_TABS).withDefault('active'),
  city: parseAsString
};
