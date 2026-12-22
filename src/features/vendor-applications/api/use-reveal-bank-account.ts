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
          browserApi().POST('/partners/applications/{vendorApplication}/reveal-bank-account', {
            params: { path: { vendorApplication: id } }
          })
        )
      ).data.account_number,
    // Private data: gone when the page is left.
    gcTime: 0
  });
