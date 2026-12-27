export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export type ImageType = (typeof IMAGE_TYPES)[number];

/** Pictures of categories and brands are small tiles (CAT-W1); the media library allows more. */
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export const isImageType = (type: string): type is ImageType =>
  (IMAGE_TYPES as readonly string[]).includes(type);

/** What is wrong with a chosen file, or null. The backend also opens it and checks its pixels. */
export function imageFileProblem(file: Pick<File, 'type' | 'size'>): string | null {
  if (!isImageType(file.type)) return "This file can't be used. Use JPG, PNG or WebP.";
  if (file.size === 0) return 'This file is empty.';
  if (file.size > MAX_IMAGE_BYTES) return 'This image is larger than 2 MB.';
  return null;
}
