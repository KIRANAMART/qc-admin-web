'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { applicationKeys } from './keys';

/** How many applications wait for a decision, for the button on the vendors list. */
export function useApplicationsToReview() {
  return useQuery({
    queryKey: [...applicationKeys.lists, 'to-review'],
    queryFn: async () =>
      (
        await unwrap(
          browserApi().GET('/partners/applications', { params: { query: { per_page: 1 } } })
        )
      ).meta.status_counts.submitted
  });
}
