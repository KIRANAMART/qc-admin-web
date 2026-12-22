'use client';

import { useMutation } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';

/** POST .../reveal-bank-account: the full account number. Writes an audit entry, so only on "Show". */
export const useRevealBankAccount = (id: string) =>
  useMutation({
    mutationFn: async () =>
      (
        await unwrap(
          browserApi().POST('/partners/vendors/{vendor}/reveal-bank-account', {
            params: { path: { vendor: id } }
          })
        )
      ).data.account_number,
    // Private data: gone when the page is left.
    gcTime: 0
  });
