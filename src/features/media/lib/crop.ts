import type { Crop, MediaImage } from '../types';

type Size = Pick<MediaImage, 'width' | 'height'>;

/** Customers can zoom into product photos; tiles of categories and brands are small. */
export const MIN_PRODUCT_PIXELS = 800;
export const MIN_TILE_PIXELS = 512;

/** Width and height after turning the picture. */
export const turned = ({ width, height }: Size, rotate: number): Size =>
  rotate % 180 === 0 ? { width, height } : { width: height, height: width };

/** The biggest square that fits. */
export const biggest = ({ width, height }: Size) => Math.min(width, height);

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/** Whole pixels, inside the picture. */
function placed(image: Size, { x, y, size, rotate }: Crop): Crop {
  const { width, height } = turned(image, rotate);
  const whole = Math.round(size);
  return {
    x: clamp(Math.round(x), 0, width - whole),
    y: clamp(Math.round(y), 0, height - whole),
    size: whole,
    rotate
  };
}

/** Where the tool starts: the saved crop, else the biggest square in the middle. */
export function startCrop(image: Size & Pick<MediaImage, 'crop'>): Crop {
  if (image.crop) return image.crop;
  const size = biggest(image);
  return placed(image, {
    x: (image.width - size) / 2,
    y: (image.height - size) / 2,
    size,
    rotate: 0
  });
}

export const moveCrop = (image: Size, crop: Crop, dx: number, dy: number): Crop =>
  placed(image, { ...crop, x: crop.x + dx, y: crop.y + dy });

/** A bigger or smaller square around the same middle. */
export function resizeCrop(image: Size, crop: Crop, size: number, min: number): Crop {
  const most = biggest(image);
  const next = clamp(size, Math.min(min, most), most);
  const shift = (crop.size - next) / 2;
  return placed(image, { ...crop, x: crop.x + shift, y: crop.y + shift, size: next });
}

/** A quarter turn to the right; the frame stays around the same part of the picture. */
export function turnCrop(image: Size, crop: Crop): Crop {
  const before = turned(image, crop.rotate);
  return placed(image, {
    x: before.height - crop.y - crop.size,
    y: crop.x,
    size: crop.size,
    rotate: (crop.rotate + 90) % 360
  });
}

export const isSquare = ({ width, height }: Size) => width === height;

/** The shorter side a customer can zoom into (as the backend counts it). */
export const usablePixels = (image: Size & Pick<MediaImage, 'crop'>) =>
  image.crop?.size ?? biggest(image);
