import {
  areaContains,
  areaKm2,
  circlePoints,
  hasCrossingLines,
  sharedPieces
} from '@/features/maps/lib/area-geometry';
import { metresBetween } from '@/features/maps/lib/coordinates';
import type { MapPoint } from '@/features/maps/types';
import { MAX_RADIUS_KM, parseRadius } from '../schemas/radius';
import type { NeighbourArea } from '../types';
import { MIN_POINTS, type AreaDraft } from './area-draft';

export interface AreaOverlap {
  store: Pick<NeighbourArea, 'store_id' | 'code' | 'name'>;
  km2: number;
  pieces: MapPoint[][];
}

export interface AreaCheck {
  /** The line of corners; null while the radius is wrong or the shape is still open. */
  points: MapPoint[] | null;
  km2: number;
  /** What is wrong with the shape itself. */
  problem: string | null;
  /** Biggest first. */
  overlaps: AreaOverlap[];
  /** Another store's area covers this store, so no area of any size fits. */
  insideOf: AreaOverlap['store'] | null;
}

/** Points are rounded when they are saved, so one drawn at the limit may be a bit over. */
const ROUNDING_METRES = 1;

/** The rules of the backend (KAN-261), checked while drawing. It checks all of them again on save. */
export function checkArea(draft: AreaDraft, pin: MapPoint, neighbours: NeighbourArea[]): AreaCheck {
  const points = pointsOf(draft, pin);
  if (!points) return { points, km2: 0, problem: null, overlaps: [], insideOf: null };

  const problem = draft.mode === 'shape' ? shapeProblem(points, pin) : null;
  // Crossing lines have no clear inside, so there is nothing to compare.
  const overlaps = hasCrossingLines(points)
    ? []
    : neighbours
        .map((store) => {
          const pieces = sharedPieces(points, store.points);
          return { store, pieces, km2: pieces.reduce((sum, piece) => sum + areaKm2(piece), 0) };
        })
        .filter(({ pieces }) => pieces.length > 0)
        .toSorted((a, b) => b.km2 - a.km2);
  return {
    points,
    km2: areaKm2(points),
    problem,
    overlaps,
    insideOf: overlaps.find(({ store }) => areaContains(store.points, pin))?.store ?? null
  };
}

function pointsOf(draft: AreaDraft, pin: MapPoint): MapPoint[] | null {
  if (draft.mode === 'shape') return draft.closed ? draft.points : null;
  const km = parseRadius(draft.radius);
  return km === null ? null : circlePoints(pin, km);
}

function shapeProblem(points: MapPoint[], pin: MapPoint): string | null {
  if (points.length < MIN_POINTS) return `Draw at least ${MIN_POINTS} points.`;
  if (hasCrossingLines(points)) {
    return 'The lines cross each other. Move the points so that no lines cross.';
  }
  if (!areaContains(points, pin)) return 'The store must be inside the area.';
  const limit = MAX_RADIUS_KM * 1000 + ROUNDING_METRES;
  if (points.some((point) => metresBetween(pin, point) > limit)) {
    return `Every point must be within ${MAX_RADIUS_KM} km of the store.`;
  }
  return null;
}

/** Less than this (km²) is a rounding difference between two outlines, not a smaller area. */
const NOTHING_LOST_KM2 = 0.02;

/** Size of the part of `before` that `after` no longer covers. */
export function lostKm2(before: MapPoint[], after: MapPoint[]): number {
  const kept = sharedPieces(before, after).reduce((sum, piece) => sum + areaKm2(piece), 0);
  const lost = areaKm2(before) - kept;
  return lost > NOTHING_LOST_KM2 ? lost : 0;
}

/** "28.3 km²"; a thin overlap never reads as 0. */
export const formatKm2 = (km2: number) => `${Math.max(0.1, km2).toFixed(1)} km²`;
