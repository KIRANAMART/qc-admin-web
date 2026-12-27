import { parseAsString, parseAsStringLiteral } from 'nuqs';

/** Built in = the shop needs it; own = made by staff. */
export const KINDS = ['built_in', 'own'] as const;
export type AttributeKind = (typeof KINDS)[number];

/** `attribute` value of the empty panel. */
export const NEW = 'new';

/** Search, filter and the open panel (by code, e.g. ?attribute=flavour) are in the URL. */
export const attributeUrlState = {
  q: parseAsString.withDefault(''),
  type: parseAsStringLiteral(KINDS),
  attribute: parseAsString
};

export const attributeHref = (code: string) =>
  `/dashboard/catalog/attributes?attribute=${encodeURIComponent(code)}`;
