import { parseAsInteger, parseAsString, parseAsStringLiteral } from 'nuqs';

export const MEDIA_PATH = '/dashboard/catalog/media';
export const MEDIA_PAGE_SIZE = 40;

export const MEDIA_SHOW = ['all', 'in_use', 'unused', 'no_alt_text', 'failed'] as const;
export type MediaShow = (typeof MEDIA_SHOW)[number];

/** Search, filter, page and the open picture are in the URL (CAT-W2.3). */
export const mediaUrlState = {
  q: parseAsString.withDefault(''),
  show: parseAsStringLiteral(MEDIA_SHOW).withDefault('all'),
  page: parseAsInteger.withDefault(1),
  image: parseAsString
};

export const imageHref = (id: string) => `${MEDIA_PATH}?image=${encodeURIComponent(id)}`;
