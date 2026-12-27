// Places around a store, for tests that draw areas (KAN-269).
export interface Point {
  latitude: number;
  longitude: number;
}

const KM_PER_DEGREE = 111.195;
const kmPerDegreeEast = (latitude: number) => KM_PER_DEGREE * Math.cos((latitude * Math.PI) / 180);

/** The place this many km east and north of a point. */
export const placeFrom = ({ latitude, longitude }: Point, east: number, north: number): Point => ({
  latitude: Number((latitude + north / KM_PER_DEGREE).toFixed(6)),
  longitude: Number((longitude + east / kmPerDegreeEast(latitude)).toFixed(6))
});

/** How many km east and north of `from` a place is. */
export const offsetFrom = (from: Point, to: Point) => ({
  east: (to.longitude - from.longitude) * kmPerDegreeEast(from.latitude),
  north: (to.latitude - from.latitude) * KM_PER_DEGREE
});
