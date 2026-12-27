import type { components } from '@kiranamart/api-admin';

// Shapes come from the generated /admin/v1 client (KAN-46); never hand-written.
/** One picture of the media library. */
export type MediaImage = components['schemas']['ImageResource'];
/** With everything that uses it and a short link to the original. */
export type MediaImageDetail = components['schemas']['ImageDetailResource'];
/** A square of the original after turning it, in pixels. */
export type Crop = components['schemas']['CropImageRequest']['crop'] & object;
