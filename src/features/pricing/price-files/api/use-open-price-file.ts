'use client';

import { useMutation } from '@tanstack/react-query';
import { openLink } from '@/features/catalog-import/lib/open-link';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';

/** Opens the file as it was sent, or its left-out rows. Each time a fresh link of 5 minutes. */
export const useOpenPriceFile = (id: string) =>
  useMutation({
    mutationFn: async (which: 'original' | 'errors') => {
      const params = { path: { price_file: id } };
      const { data } = await unwrap(
        which === 'original'
          ? browserApi().GET('/pricing/price-files/{price_file}/file', { params })
          : browserApi().GET('/pricing/price-files/{price_file}/error-file', { params })
      );
      openLink(data.url, data.file_name);
    }
  });
