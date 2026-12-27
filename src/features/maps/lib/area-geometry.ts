import { difference, intersection } from 'polyclip-ts';
import type { MapPoint } from '../types';
import { fromPlane, toPlane, type PlanePoint } from './local-plane';

// Areas are closed lines of corners; the last corner joins the first, as in the backend.

/** A circle as a line of corners. The backend saves one with 64. */
export function circlePoints(centre: MapPoint, km: number, corners = 64): MapPoint[] {
  return Array.from({ length: corners }, (_, i) => {
    const angle = (2 * Math.PI * i) / corners;
    return fromPlane(centre, [Math.sin(angle) * km * 1000, Math.cos(angle) * km * 1000]);
  });
}

/** Twice the area with a sign: positive when the corners run anticlockwise. */
function signedDouble(ring: PlanePoint[]): number {
  return ring.reduce((sum, [x, y], i) => {
    const [nx, ny] = ring[(i + 1) % ring.length]!;
    return sum + x * ny - nx * y;
  }, 0);
}

const squareMetres = (ring: PlanePoint[]) => Math.abs(signedDouble(ring)) / 2;

export function areaKm2(points: MapPoint[]): number {
  if (points.length < 3) return 0;
  return squareMetres(points.map((point) => toPlane(points[0]!, point))) / 1_000_000;
}

const turn = (a: PlanePoint, b: PlanePoint, c: PlanePoint) =>
  Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));

const inBox = (a: PlanePoint, b: PlanePoint, p: PlanePoint) =>
  Math.min(a[0], b[0]) <= p[0] &&
  p[0] <= Math.max(a[0], b[0]) &&
  Math.min(a[1], b[1]) <= p[1] &&
  p[1] <= Math.max(a[1], b[1]);

/** Two lines that cross or touch. */
function meet(a: PlanePoint, b: PlanePoint, c: PlanePoint, d: PlanePoint): boolean {
  const [t1, t2, t3, t4] = [turn(a, b, c), turn(a, b, d), turn(c, d, a), turn(c, d, b)];
  if (t1 !== t2 && t3 !== t4) return true;
  return (
    (t1 === 0 && inBox(a, b, c)) ||
    (t2 === 0 && inBox(a, b, d)) ||
    (t3 === 0 && inBox(c, d, a)) ||
    (t4 === 0 && inBox(c, d, b))
  );
}

/** True when two sides of the shape cross or touch, or a side runs back over the one before. */
export function hasCrossingLines(points: MapPoint[]): boolean {
  if (points.length < 3) return false;
  const ring = points.map((point) => toPlane(points[0]!, point));
  const n = ring.length;
  const corner = (i: number) => ring[i % n]!;
  for (let i = 0; i < n; i++) {
    const [a, b, c] = [corner(i), corner(i + 1), corner(i + 2)];
    const goesBack = (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]) < 0;
    if (turn(a, b, c) === 0 && goesBack) return true;
    for (let j = i + 2; j < n; j++) {
      // The last side and the first one share a corner.
      if ((j + 1) % n !== i && meet(a, b, corner(j), corner(j + 1))) return true;
    }
  }
  return false;
}

function ringContains(ring: PlanePoint[], [x, y]: PlanePoint): boolean {
  let inside = false;
  ring.forEach(([ax, ay], i) => {
    const [bx, by] = ring[(i + 1) % ring.length]!;
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  });
  return inside;
}

export const areaContains = (points: MapPoint[], point: MapPoint): boolean =>
  ringContains(
    points.map((corner) => toPlane(point, corner)),
    [0, 0]
  );

function boxesApart(a: PlanePoint[], b: PlanePoint[]): boolean {
  return [0, 1].some((axis) => {
    const of = (ring: PlanePoint[]) => ring.map((p) => p[axis]!);
    return Math.max(...of(a)) < Math.min(...of(b)) || Math.max(...of(b)) < Math.min(...of(a));
  });
}

/** The clipping library repeats the first corner at the end. */
const openRing = (ring: [number, number][]): PlanePoint[] => ring.slice(0, -1);

const distance = (a: PlanePoint, b: PlanePoint) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const perimeter = (ring: PlanePoint[]) =>
  ring.reduce((sum, p, i) => sum + distance(p, ring[(i + 1) % ring.length]!), 0);

/**
 * Touching borders differ by the rounding of their corners, so strips narrower than about a metre
 * don't count (the backend has the same limit). Area / perimeter is half the width of a strip.
 */
const isRealPiece = (ring: PlanePoint[]) => squareMetres(ring) / perimeter(ring) > 0.5;

/** The parts two areas share; empty when they are apart or only touch. */
export function sharedPieces(a: MapPoint[], b: MapPoint[]): MapPoint[][] {
  if (a.length < 3 || b.length < 3) return [];
  const origin = a[0]!;
  const ringA = a.map((p) => toPlane(origin, p));
  const ringB = b.map((p) => toPlane(origin, p));
  if (boxesApart(ringA, ringB)) return [];
  return intersection([ringA], [ringB])
    .map((polygon) => openRing(polygon[0]!))
    .filter(isRealPiece)
    .map((ring) => ring.map((p) => fromPlane(origin, p)));
}

/** Nearest place on the side a-b. */
function nearestOnSide(a: PlanePoint, b: PlanePoint, p: PlanePoint): PlanePoint {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const length2 = dx * dx + dy * dy;
  if (length2 === 0) return a;
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / length2));
  return [a[0] + t * dx, a[1] + t * dy];
}

/** A point near a corner or a side of another area goes exactly there, so no gap is left. */
export function snapToAreas(point: MapPoint, areas: MapPoint[][], withinMetres: number): MapPoint {
  const here: PlanePoint = [0, 0];
  const rings = areas.map((area) => area.map((corner) => toPlane(point, corner)));
  const nearest = (candidates: PlanePoint[]) =>
    candidates.reduce<PlanePoint | null>(
      (best, p) => (distance(p, here) < (best ? distance(best, here) : withinMetres) ? p : best),
      null
    );
  // Corners first: two areas share a border only when it bends in the same places.
  const found =
    nearest(rings.flat()) ??
    nearest(
      rings.flatMap((ring) =>
        ring.map((p, i) => nearestOnSide(p, ring[(i + 1) % ring.length]!, here))
      )
    );
  return found ? fromPlane(point, found) : point;
}

/** How round corners may get lost after a trim, as a part of the size of the shape. */
const SIMPLIFY_PART = 0.015;
const ON_BORDER_METRES = 0.5;

/**
 * Cuts off what other areas already cover and keeps the piece with the store in it. Null when no
 * single shape is left: the store itself is covered, or another area lies completely inside.
 */
export function trimToFit({
  points,
  pin,
  others,
  maxPoints,
  round
}: {
  points: MapPoint[];
  pin: MapPoint;
  others: MapPoint[][];
  maxPoints: number;
  /** The shape was a circle: leave out corners a person would not miss. */
  round: boolean;
}): MapPoint[] | null {
  const ring = points.map((p) => toPlane(pin, p));
  const cutters = others.map((area) => area.map((p) => toPlane(pin, p)));
  const near = cutters.filter((cutter) => !boxesApart(ring, cutter));
  if (near.length === 0) return points;

  const pieces = difference([ring], ...near.map((cutter) => [cutter]));
  const piece = pieces.find((polygon) => ringContains(openRing(polygon[0]!), [0, 0]));
  if (!piece || piece.length > 1) return null;

  const kept = openRing(piece[0]!);
  const isOnBorder = (p: PlanePoint) =>
    near.some((cutter) =>
      cutter.some(
        (a, i) =>
          distance(nearestOnSide(a, cutter[(i + 1) % cutter.length]!, p), p) < ON_BORDER_METRES
      )
    );
  const tolerance = round ? SIMPLIFY_PART * Math.sqrt(squareMetres(kept) / Math.PI) : 0;
  const result = dropCorners(kept, isOnBorder, tolerance, maxPoints).map((p) => fromPlane(pin, p));
  const isValid =
    result.length >= 3 &&
    result.length <= maxPoints &&
    !hasCrossingLines(result) &&
    areaContains(result, pin);
  return isValid ? result : null;
}

/**
 * Leaves out the least visible corners, one by one. Only corners that point outwards and are not on
 * a border: without them the shape gets a bit smaller, never larger, so no new overlap appears.
 */
function dropCorners(
  ring: PlanePoint[],
  isOnBorder: (p: PlanePoint) => boolean,
  tolerance: number,
  maxPoints: number
): PlanePoint[] {
  const outwards = Math.sign(signedDouble(ring));
  const corners = ring.map((p) => ({ p, fixed: isOnBorder(p) }));
  for (;;) {
    let best = -1;
    let bestMetres = corners.length > maxPoints ? Infinity : tolerance;
    corners.forEach(({ p, fixed }, i) => {
      if (fixed) return;
      const before = corners.at(i - 1)!.p;
      const after = corners[(i + 1) % corners.length]!.p;
      if (turn(before, p, after) === -outwards) return;
      const metres = distance(nearestOnSide(before, after, p), p);
      if (metres < bestMetres) [best, bestMetres] = [i, metres];
    });
    if (best < 0 || corners.length <= 3) return corners.map(({ p }) => p);
    corners.splice(best, 1);
  }
}
