import type { MapPoint } from '../types';
import { METRES_PER_DEGREE, metresPerLongitude } from './area-bounds';

// Flat projection of the fake map: good enough for the few kilometres it shows.
export const METRES_PER_PIXEL = 5;

export interface Offset {
  x: number;
  y: number;
}

/** Pixels right (x) and down (y) from the middle of the map. */
export function toOffset(origin: MapPoint, point: MapPoint): Offset {
  return {
    x: ((point.longitude - origin.longitude) * metresPerLongitude(origin)) / METRES_PER_PIXEL,
    y: ((origin.latitude - point.latitude) * METRES_PER_DEGREE) / METRES_PER_PIXEL
  };
}

const sixDecimals = (n: number) => Number(n.toFixed(6));

export function toPoint(origin: MapPoint, { x, y }: Offset): MapPoint {
  return {
    latitude: sixDecimals(origin.latitude - (y * METRES_PER_PIXEL) / METRES_PER_DEGREE),
    longitude: sixDecimals(origin.longitude + (x * METRES_PER_PIXEL) / metresPerLongitude(origin))
  };
}
