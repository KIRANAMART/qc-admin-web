'use client';

import { useMutation } from '@tanstack/react-query';
import { openLink } from '@/features/catalog-import/lib/open-link';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';

/** GET /inventory/purchase-orders/{id}/pdf: what the supplier gets. That of a draft says so. */
export const useDownloadOrder = () =>
  useMutation({
    mutationFn: async ({ id, number }: { id: string; number: string }) => {
      const pdf = await unwrap(
        browserApi().GET('/inventory/purchase-orders/{purchase_order}/pdf', {
          params: { path: { purchase_order: id } },
          headers: { Accept: 'application/pdf' },
          parseAs: 'blob'
        })
      );
      const url = URL.createObjectURL(pdf as unknown as Blob);
      openLink(url, `${number}.pdf`);
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    },
    meta: { handlesOwnErrors: true }
  });
