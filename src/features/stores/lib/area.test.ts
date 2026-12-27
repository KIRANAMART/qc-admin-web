import { describe, expect, it } from 'vitest';
import { circlePoints } from '@/features/maps/lib/area-geometry';
import { fromPlane } from '@/features/maps/lib/local-plane';
import { nearestRadius, parseRadius } from '../schemas/radius';
import { neighbour, savedRadius, savedShape, storePin as pin } from '../test-utils';
import { checkArea, formatKm2, lostKm2 } from './area-check';
import { areaReducer, draftOf, sameArea, startState, type AreaAction } from './area-draft';
import { overlapText } from './area-text';

const at = (x: number, y: number) => fromPlane(pin, [x * 1000, y * 1000]);
const shape = (...corners: [number, number][]) => ({
  mode: 'shape' as const,
  closed: true,
  points: corners.map(([x, y]) => at(x, y))
});
const run = (first: Parameters<typeof startState>[0], ...actions: AreaAction[]) =>
  actions.reduce(areaReducer, startState(first));

describe('radius', () => {
  it('takes 0.5 to 10 in steps of 0.1', () => {
    expect(['0.5', '3', ' 3.2 ', '10'].map(parseRadius)).toEqual([0.5, 3, 3.2, 10]);
    expect(['', '0.4', '10.1', '3.25', '-1', '1e1', 'abc'].map(parseRadius)).toEqual(
      Array.from({ length: 7 }, () => null)
    );
    expect([0.1, 3.24, 99].map(nearestRadius)).toEqual([0.5, 3.2, 10]);
  });
});

describe('area draft', () => {
  it('starts with the saved area, or a suggested 3 km', () => {
    expect(draftOf(null)).toEqual({ mode: 'radius', radius: '3.0' });
    expect(draftOf(savedRadius())).toEqual({ mode: 'radius', radius: '3.2' });
    expect(draftOf(savedShape()).mode).toBe('shape');
    expect(sameArea(draftOf(savedRadius()), { mode: 'radius', radius: '3.20' })).toBe(true);
  });

  it('a circle becomes 12 points; Undo brings it back', () => {
    const state = run(null, { type: 'to-shape', pin });
    expect(state.draft).toMatchObject({ mode: 'shape', closed: true, circle: '3.0' });
    expect(state.draft.mode === 'shape' && state.draft.points).toHaveLength(12);
    expect(areaReducer(state, { type: 'undo' }).draft).toEqual({ mode: 'radius', radius: '3.0' });
  });

  it('draws a new shape point by point and closes it from 3 points', () => {
    const points = [at(-1, -1), at(1, -1), at(0, 1)];
    const add = points.map((point): AreaAction => ({ type: 'add', point }));
    const two = run(savedShape(), { type: 'draw-new' }, ...add.slice(0, 2), { type: 'close' });
    expect(two.draft).toMatchObject({ closed: false });
    const done = run(savedShape(), { type: 'draw-new' }, ...add, { type: 'close' });
    expect(done.draft).toEqual({ mode: 'shape', points, closed: true });
  });

  it('one drag is one step for Undo; two drags are two', () => {
    const move = (x: number): AreaAction => ({ type: 'move', index: 0, point: at(x, 0) });
    const grab: AreaAction = { type: 'select', index: 0 };
    const state = run(savedShape(), grab, move(-2), move(-3), grab, move(-4));
    expect(state.history).toHaveLength(2);
    const back = areaReducer(state, { type: 'undo' });
    expect(back.draft.mode === 'shape' && back.draft.points[0]).toEqual(at(-3, 0));
  });

  it('inserts after a side, and never leaves fewer than 3 points', () => {
    const inserted = run(savedShape(), { type: 'insert', index: 0, point: at(0, -3) });
    expect(inserted.draft.mode === 'shape' && inserted.draft.points[1]).toEqual(at(0, -3));
    expect(inserted.selected).toBe(1);
    const remove: AreaAction = { type: 'remove', index: 0 };
    const state = run(savedShape(), remove, remove, remove);
    expect(state.draft.mode === 'shape' && state.draft.points).toHaveLength(3);
  });
});

describe('checkArea', () => {
  const east = neighbour(circlePoints(at(6, 0), 3.5));

  it('a circle that only stays away or touches is fine', () => {
    const check = checkArea({ mode: 'radius', radius: '2.4' }, pin, [east]);
    expect(check).toMatchObject({ problem: null, overlaps: [], insideOf: null });
    expect(formatKm2(check.km2)).toBe('18.1 km²');
  });

  it('names the store it overlaps and how much', () => {
    const check = checkArea({ mode: 'radius', radius: '4.6' }, pin, [east]);
    expect(check.overlaps).toHaveLength(1);
    expect(check.overlaps[0]!.km2).toBeGreaterThan(5);
    expect(overlapText(check).title).toBe('Overlaps Koramangala (BLR-02).');
  });

  it('a store inside another area is told to change that one first', () => {
    const around = neighbour(circlePoints(at(1, 0), 2));
    const check = checkArea({ mode: 'radius', radius: '0.5' }, pin, [around]);
    expect(overlapText(check).title).toMatch(/^This store is inside the area of Koramangala/);
  });

  it('tells what is wrong with a shape', () => {
    const problem = (...corners: [number, number][]) =>
      checkArea(shape(...corners), pin, []).problem;
    expect(problem([-1, -1], [1, 1], [1, -1], [-1, 1])).toMatch(/lines cross/);
    expect(problem([1, 1], [2, 1], [2, 2])).toBe('The store must be inside the area.');
    expect(problem([-1, -1], [10.5, 0], [-1, 1])).toMatch(/within 10 km/);
    expect(problem([-1, -1], [1, -1], [0, 1])).toBeNull();
  });

  it('nothing to check while the radius is wrong or the shape is open', () => {
    expect(checkArea({ mode: 'radius', radius: '' }, pin, [east]).points).toBeNull();
    const open = { ...shape([-1, -1], [1, -1], [0, 1]), closed: false };
    expect(checkArea(open, pin, [east]).points).toBeNull();
  });

  it('measures what a new area leaves out, also when it lies inside the old one', () => {
    const old = circlePoints(pin, 3);
    expect(lostKm2(old, circlePoints(pin, 2))).toBeCloseTo(15.7, 0);
    expect(lostKm2(old, circlePoints(pin, 4))).toBe(0);
    expect(lostKm2(old, old)).toBe(0);
  });
});
