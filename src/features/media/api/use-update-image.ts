'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { MediaImage } from '../types';
import { refreshPictures } from './refresh-pictures';

/** PATCH /catalog/media/{id}: the alt text. */
export function useUpdateImage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      image,
      altText
    }: {
      image: Pick<MediaImage, 'id' | 'version'>;
      altText: string;
    }) =>
      (
        await unwrap(
          browserApi().PATCH('/catalog/media/{image}', {
            params: { path: { image: image.id } },
            body: { alt_text: altText.trim() || null, version: image.version }
          })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    onSuccess: () => refreshPictures(queryClient)
  });
}
