import type { MapArea, MapPoint } from '../types';

export const METRES_PER_DEGREE = 111_320;

/** Metres of one degree of longitude at this place: fewer the farther from the equator. */
export const metresPerLongitude = ({ latitude }: MapPoint) =>
  METRES_PER_DEGREE * Math.cos((latitude * Math.PI) / 180);

/** The box, in degrees, that holds every circle completely. */
export function areaBounds(areas: MapArea[]) {
  const sides = areas.map(({ point, radiusKm }) => {
    const up = (radiusKm * 1000) / METRES_PER_DEGREE;
    const right = (radiusKm * 1000) / metresPerLongitude(point);
    return {
      north: point.latitude + up,
      south: point.latitude - up,
      east: point.longitude + right,
      west: point.longitude - right
    };
  });
  return {
    north: Math.max(...sides.map((side) => side.north)),
    south: Math.min(...sides.map((side) => side.south)),
    east: Math.max(...sides.map((side) => side.east)),
    west: Math.min(...sides.map((side) => side.west))
  };
}
