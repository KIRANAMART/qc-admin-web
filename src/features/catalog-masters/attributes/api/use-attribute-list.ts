'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { attributeKeys } from './keys';

/**
 * GET /catalog/attributes: all of them (35 at most), built in first. Search and filter happen in the
 * browser, so a panel opened by its link always finds its attribute.
 */
export function useAttributeList() {
  return useQuery({
    queryKey: attributeKeys.lists,
    queryFn: async () => (await unwrap(browserApi().GET('/catalog/attributes'))).data
  });
}
