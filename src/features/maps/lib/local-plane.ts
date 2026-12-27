import type { MapPoint } from '../types';

const METRES_PER_DEGREE = 111_320;

/** Metres east (x) and north (y) of an origin. */
export type PlanePoint = [x: number, y: number];

const metresPerLongitude = (origin: MapPoint) =>
  METRES_PER_DEGREE * Math.cos((origin.latitude * Math.PI) / 180);

/** Flat metres around `origin`: right to about 0.2 % for the few kilometres around one store. */
export const toPlane = (origin: MapPoint, point: MapPoint): PlanePoint => [
  (point.longitude - origin.longitude) * metresPerLongitude(origin),
  (point.latitude - origin.latitude) * METRES_PER_DEGREE
];

const sixDecimals = (n: number) => Number(n.toFixed(6));

/** Back to latitude and longitude, rounded to about 10 cm like the backend stores them. */
export const fromPlane = (origin: MapPoint, [x, y]: PlanePoint): MapPoint => ({
  latitude: sixDecimals(origin.latitude + y / METRES_PER_DEGREE),
  longitude: sixDecimals(origin.longitude + x / metresPerLongitude(origin))
});
