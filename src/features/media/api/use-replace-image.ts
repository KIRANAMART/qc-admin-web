'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ImagePurpose } from '@/features/catalog-masters/shared/types';
import type { MediaImage } from '../types';
import { refreshPictures } from './refresh-pictures';
import { sendPhoto } from './send-photo';

/** Puts another file in the place of a picture, through our own server (upload-image.ts). */
export function useReplaceImage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      image,
      file,
      usedFor
    }: {
      image: Pick<MediaImage, 'id' | 'version'>;
      file: File;
      usedFor: ImagePurpose;
    }) =>
      sendPhoto(`/${encodeURIComponent(image.id)}/replace`, file, {
        used_for: usedFor,
        version: String(image.version)
      }),
    meta: { handlesOwnErrors: true },
    onSettled: () => refreshPictures(queryClient)
  });
}
