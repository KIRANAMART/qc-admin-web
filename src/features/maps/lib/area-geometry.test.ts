import { describe, expect, it } from 'vitest';
import type { MapPoint } from '../types';
import {
  areaContains,
  areaKm2,
  circlePoints,
  hasCrossingLines,
  sharedPieces,
  snapToAreas,
  trimToFit
} from './area-geometry';
import { metresBetween } from './coordinates';
import { fromPlane } from './local-plane';

const pin: MapPoint = { latitude: 12.9719, longitude: 77.6412 };
/** Corners in kilometres east and north of the pin. */
const shape = (...corners: [number, number][]) =>
  corners.map(([x, y]) => fromPlane(pin, [x * 1000, y * 1000]));
const square = (x: number, y: number, size: number) =>
  shape([x, y], [x + size, y], [x + size, y + size], [x, y + size]);
const shared = (a: MapPoint[], b: MapPoint[]) =>
  sharedPieces(a, b).reduce((sum, piece) => sum + areaKm2(piece), 0);
const trim = (points: MapPoint[], others: MapPoint[][], round = false, maxPoints = 100) =>
  trimToFit({ points, pin, others, maxPoints, round });

describe('area geometry', () => {
  it('a circle keeps its distance and its size', () => {
    const circle = circlePoints(pin, 3);
    expect(circle).toHaveLength(64);
    for (const point of circle) expect(metresBetween(pin, point) / 3000).toBeCloseTo(1, 2);
    expect(areaKm2(circle)).toBeCloseTo(28.2, 1);
  });

  it('knows what is inside', () => {
    expect(areaContains(square(-1, -1, 2), pin)).toBe(true);
    expect(areaContains(square(1, 1, 2), pin)).toBe(false);
  });

  it('finds lines that cross, touch or run back', () => {
    expect(hasCrossingLines(square(-1, -1, 2))).toBe(false);
    expect(hasCrossingLines(circlePoints(pin, 3))).toBe(false);
    expect(hasCrossingLines(shape([-1, -1], [1, 1], [1, -1], [-1, 1]))).toBe(true);
    // A corner on another side.
    expect(hasCrossingLines(shape([-1, -1], [1, -1], [1, 1], [0, -1], [-1, 1]))).toBe(true);
    // Out and back over the same line.
    expect(hasCrossingLines(shape([0, 0], [2, 0], [1, 0], [1, 2]))).toBe(true);
  });

  it('measures the shared part; touching borders are not an overlap', () => {
    expect(shared(square(0, 0, 2), square(1, 1, 2))).toBeCloseTo(1, 2);
    expect(shared(square(0, 0, 2), square(2, 0, 2))).toBe(0);
    expect(shared(square(0, 0, 2), square(1.9995, 0, 2))).toBe(0);
    expect(shared(square(0, 0, 2), square(1.99, 0, 2))).toBeGreaterThan(0);
    expect(shared(square(0, 0, 2), square(5, 5, 2))).toBe(0);
  });

  it('snaps to a corner first, then to a side, and only when near', () => {
    const other = square(1, 0, 1);
    const near = (x: number, y: number) => snapToAreas(shape([x, y])[0]!, [other], 100);
    expect(metresBetween(near(0.97, 0.02), shape([1, 0])[0]!)).toBeLessThan(0.3);
    expect(metresBetween(near(0.95, 0.5), shape([1, 0.5])[0]!)).toBeLessThan(0.3);
    expect(near(0.5, 0.5)).toEqual(shape([0.5, 0.5])[0]);
  });

  it('trims the overlap and leaves none', () => {
    const others = [square(1, -4, 8), circlePoints(fromPlane(pin, [-4000, 0]), 2)];
    const circle = circlePoints(pin, 3);
    const trimmed = trim(circle, others, true)!;
    expect(others.flatMap((other) => sharedPieces(trimmed, other))).toEqual([]);
    expect(areaContains(trimmed, pin)).toBe(true);
    // Fewer corners to drag, but nearly the same size as the exact cut.
    const exact = trim(circle, others)!;
    expect(trimmed.length).toBeLessThan(exact.length);
    expect(areaKm2(trimmed) / areaKm2(exact)).toBeGreaterThan(0.95);
  });

  it('trim keeps the piece with the store and stays within the most points', () => {
    const cut = trim(square(-3, -1, 6), [shape([1, -9], [2, -9], [2, 9], [1, 9])])!;
    expect(areaKm2(cut)).toBeCloseTo(24, 0);
    const few = trim(circlePoints(pin, 3), [square(1, -4, 8)], false, 20)!;
    expect(few.length).toBeLessThanOrEqual(20);
    expect(sharedPieces(few, square(1, -4, 8))).toEqual([]);
  });

  it('trim gives up when the store is covered or a hole would be left', () => {
    expect(trim(circlePoints(pin, 3), [square(-1, -1, 2)])).toBeNull();
    expect(trim(circlePoints(pin, 3), [square(1, 1, 0.5)])).toBeNull();
  });
});
