import { countOf } from '@/features/catalog-masters/shared/lib/format';
import type { MediaImage, MediaImageDetail } from '../types';
import type { MediaShow } from './url-state';

/** How often a page looks again while shop sizes are being made. */
export const POLL_MS = 5_000;

export const MAX_ALT_TEXT = 125;

export const SHOW_LABELS: Record<Exclude<MediaShow, 'all'>, string> = {
  in_use: 'In use',
  unused: 'Not used',
  no_alt_text: 'No alt text',
  failed: 'Failed'
};

const TYPES: Record<string, string> = {
  'image/jpeg': 'JPG',
  'image/png': 'PNG',
  'image/webp': 'WebP'
};

/** "640 KB", "2.4 MB". */
export function fileSize(bytes: number): string {
  const kb = bytes / 1024;
  if (kb < 1000) return `${Math.max(1, Math.round(kb))} KB`;
  return `${(kb / 1024).toFixed(1).replace(/\.0$/, '')} MB`;
}

export const pixels = ({ width, height }: Pick<MediaImage, 'width' | 'height'>) =>
  `${width} x ${height} px`;

/** "1400 x 1400 px, 640 KB, JPG". */
export const fileFacts = (image: MediaImage) =>
  [pixels(image), fileSize(image.size_bytes), TYPES[image.mime_type]].filter(Boolean).join(', ');

/** "Not used", "Used once", "Used in 3 places". */
export function usesText(uses: number): string {
  if (uses === 0) return 'Not used';
  return uses === 1 ? 'Used once' : `Used in ${uses} places`;
}

type Use = MediaImageDetail['used_by'][number];

/** "Image 2, shown for 1 l", "Main image", "Brand logo". */
export function placeText({ type, position, pack_size: size }: Use): string {
  if (type === 'brand') return 'Brand logo';
  if (type === 'category') return 'Category picture';
  const place = position === null || position <= 1 ? 'Main image' : `Image ${position}`;
  return size ? `${place}, shown for ${size}` : place;
}

export const productsUsing = (image: MediaImageDetail) =>
  new Set(image.used_by.flatMap(({ type, id }) => (type === 'product' ? [id] : []))).size;

/** What a change of this picture touches: "2 products", "1 product and 1 brand". */
export function usersText(image: MediaImageDetail): string {
  const count = (type: Use['type']) =>
    new Set(image.used_by.flatMap((use) => (use.type === type ? [use.id] : []))).size;
  const parts = [
    [count('product'), 'product'] as const,
    [count('brand'), 'brand'] as const,
    [count('category'), 'category', 'categories'] as const
  ].flatMap(([n, one, many]) => (n > 0 ? [countOf(n, one, many)] : []));
  return parts.join(', ').replace(/, ([^,]*)$/, ' and $1');
}
