'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { staffUserKeys, type StaffUserListParams } from './keys';

/** GET /access/users: one server page; search/filters/paging live in the URL (IAM-W2.1). */
export function useStaffUserList(params: StaffUserListParams) {
  return useQuery({
    queryKey: staffUserKeys.list(params),
    queryFn: () =>
      unwrap(
        browserApi().GET('/access/users', {
          params: {
            query: {
              page: params.page,
              per_page: params.perPage,
              // The wireframe searches from 2 characters on.
              search: params.search.trim().length >= 2 ? params.search.trim() : undefined,
              status: params.status ?? undefined,
              role_id: params.roleId ?? undefined
            }
          }
        })
      ),
    // Keep the old page on screen (dimmed) while the next one loads.
    placeholderData: keepPreviousData
  });
}
