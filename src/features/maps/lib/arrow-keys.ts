import { toPoint, type Offset } from './fake-projection';
import type { MapPoint } from '../types';

/** One step is 10 metres (2 pixels at 5 m per pixel). */
const STEPS: Record<string, Offset> = {
  ArrowUp: { x: 0, y: -2 },
  ArrowDown: { x: 0, y: 2 },
  ArrowLeft: { x: -2, y: 0 },
  ArrowRight: { x: 2, y: 0 }
};

/** Where an arrow key moves the pin, or null for any other key. Same on every map. */
export function moveByKey(from: MapPoint, key: string): MapPoint | null {
  const step = STEPS[key];
  return step ? toPoint(from, step) : null;
}
