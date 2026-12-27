import type { MapPoint } from '../types';
import { fromPlane, toPlane } from './local-plane';

// Flat projection of the fake map: good enough for the few kilometres it shows.
export const METRES_PER_PIXEL = 5;

export interface Offset {
  x: number;
  y: number;
}

/** Pixels right (x) and down (y) from the middle of the map. */
export function toOffset(
  origin: MapPoint,
  point: MapPoint,
  metresPerPixel = METRES_PER_PIXEL
): Offset {
  const [east, north] = toPlane(origin, point);
  return { x: east / metresPerPixel, y: -north / metresPerPixel };
}

export function toPoint(
  origin: MapPoint,
  { x, y }: Offset,
  metresPerPixel = METRES_PER_PIXEL
): MapPoint {
  return fromPlane(origin, [x * metresPerPixel, -y * metresPerPixel]);
}
