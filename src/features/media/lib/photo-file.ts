import { imageFileProblem } from '@/features/catalog-masters/shared/lib/image-file';
import { MIN_PRODUCT_PIXELS } from './crop';

const MAX_SIDE = 8000;
const MAX_MEGAPIXELS = 25;

/** Pixels of a chosen file; null when this browser can't tell. Throws when it is not a picture. */
async function sizeOf(file: File): Promise<{ width: number; height: number } | null> {
  if (typeof createImageBitmap === 'undefined') return null;
  const bitmap = await createImageBitmap(file);
  const { width, height } = bitmap;
  bitmap.close();
  return { width, height };
}

/**
 * What is wrong with a product photo, or null. Checked before it is sent, so nobody waits for a file
 * that is refused anyway. The backend checks all of it again.
 */
export async function photoProblem(file: File): Promise<string | null> {
  const wrong = imageFileProblem(file, 'product');
  if (wrong) return wrong;
  let size;
  try {
    size = await sizeOf(file);
  } catch {
    return 'This file could not be opened. It may be damaged.';
  }
  if (!size) return null;
  const { width, height } = size;
  if (Math.min(width, height) < MIN_PRODUCT_PIXELS) {
    return `Only ${width} x ${height} px. Use at least ${MIN_PRODUCT_PIXELS} x ${MIN_PRODUCT_PIXELS}.`;
  }
  if (Math.max(width, height) > MAX_SIDE || width * height > MAX_MEGAPIXELS * 1_000_000) {
    return `${width} x ${height} px is too big. Use up to ${MAX_MEGAPIXELS} megapixels.`;
  }
  return null;
}
