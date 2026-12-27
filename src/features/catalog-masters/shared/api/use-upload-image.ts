'use client';

import { useIsMutating, useMutation } from '@tanstack/react-query';
import { ApiError } from '@/lib/api/api-error';
import type { CatalogImage, ImagePurpose } from '../types';

export const IMAGES_ROUTE = '/api/catalog/images';
const UPLOAD_KEY = ['catalog', 'upload-image'];

async function upload(file: File, usedFor: ImagePurpose): Promise<CatalogImage> {
  const body = new FormData();
  body.set('file', file);
  body.set('used_for', usedFor);
  let response: Response;
  try {
    response = await fetch(IMAGES_ROUTE, { method: 'POST', body });
  } catch {
    throw new ApiError(0);
  }
  const answer: unknown = await response.json().catch(() => null);
  if (!response.ok) throw ApiError.fromResponse(response, answer);
  return (answer as { data: CatalogImage }).data;
}

/** Puts a picture into the media library through our own server (server/upload-image.ts). */
export function useUploadImage(usedFor: ImagePurpose) {
  return useMutation({
    mutationKey: UPLOAD_KEY,
    mutationFn: (file: File) => upload(file, usedFor),
    // The image field shows what went wrong.
    meta: { handlesOwnErrors: true }
  });
}

/** True while a picture is on its way, so a form doesn't save without it. */
export const useIsUploadingImage = () => useIsMutating({ mutationKey: UPLOAD_KEY }) > 0;
