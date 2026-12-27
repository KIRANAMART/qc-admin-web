import type { ImagePurpose } from '../types';

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export type ImageType = (typeof IMAGE_TYPES)[number];

const MB = 1024 * 1024;
/** Pictures of categories and brands are small tiles (CAT-W1). */
export const MAX_IMAGE_BYTES = 2 * MB;
/** Customers can zoom into product photos, so they may be larger (CAT-W2). */
export const MAX_PHOTO_BYTES = 10 * MB;

export const isImageType = (type: string): type is ImageType =>
  (IMAGE_TYPES as readonly string[]).includes(type);

/** What is wrong with a chosen file, or null. The backend also opens it and checks its pixels. */
export function imageFileProblem(
  file: Pick<File, 'type' | 'size'>,
  usedFor: ImagePurpose = 'category'
): string | null {
  const most = usedFor === 'product' ? MAX_PHOTO_BYTES : MAX_IMAGE_BYTES;
  if (!isImageType(file.type)) return "This file can't be used. Use JPG, PNG or WebP.";
  if (file.size === 0) return 'This file is empty.';
  if (file.size > most) return `This image is larger than ${most / MB} MB.`;
  return null;
}
