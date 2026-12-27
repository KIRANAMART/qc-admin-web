import type { MediaImage, MediaImageDetail } from './types';

export const mediaImage = (overrides: Partial<MediaImage> = {}): MediaImage => ({
  id: 'carton',
  file_name: 'amul-toned-1l.jpg',
  alt_text: 'Amul Toned Milk, 1 l carton, front',
  status: 'ready',
  width: 1400,
  height: 1400,
  size_bytes: 655_360,
  mime_type: 'image/jpeg',
  crop: null,
  sizes: null,
  uses: 1,
  version: 2,
  created_by: 'Ravi Kumar',
  updated_by: 'Ravi Kumar',
  created_at: '2026-12-20T13:02:00+00:00',
  updated_at: '2026-12-20T13:02:00+00:00',
  ...overrides
});

export const imageDetail = (overrides: Partial<MediaImageDetail> = {}): MediaImageDetail => ({
  ...mediaImage(),
  original_url: 'https://storage.test/original.jpg',
  used_by: [
    {
      type: 'product',
      id: 'p-milk',
      name: 'Amul Toned Milk',
      number: 'PR-000482',
      position: 2,
      pack_size: '1 l'
    }
  ],
  ...overrides
});

export const sampleImages: MediaImage[] = [
  mediaImage(),
  mediaImage({ id: 'front', file_name: 'amul-toned-500.jpg', alt_text: null }),
  mediaImage({ id: 'wide', file_name: 'bottle-wide.jpg', width: 1600, height: 900, uses: 0 }),
  mediaImage({ id: 'broken', file_name: 'IMG_2044.jpg', status: 'failed', uses: 0 }),
  mediaImage({ id: 'butter', file_name: 'butter-old.jpg', alt_text: null, uses: 0 }),
  mediaImage({ id: 'logo', file_name: 'small-logo.png', width: 600, height: 600, uses: 0 })
];

export const mediaPage = (data: MediaImage[] = sampleImages, total = data.length) => ({
  data,
  meta: { total, current_page: 1, last_page: 1, per_page: 40 }
});
