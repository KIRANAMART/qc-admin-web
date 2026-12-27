'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { Crop, MediaImage } from '../types';
import { refreshPictures } from './refresh-pictures';

/** POST /catalog/media/{id}/crop. Null shows the whole picture again, on a white square. */
export function useCropImage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      image,
      crop
    }: {
      image: Pick<MediaImage, 'id' | 'version'>;
      crop: Crop | null;
    }) =>
      (
        await unwrap(
          browserApi().POST('/catalog/media/{image}/crop', {
            params: { path: { image: image.id } },
            body: { crop, version: image.version }
          })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    onSettled: () => refreshPictures(queryClient)
  });
}
