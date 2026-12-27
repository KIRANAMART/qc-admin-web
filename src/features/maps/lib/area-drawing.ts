import type { AreaTool, MapPoint } from '../types';
import { metresBetween } from './coordinates';
import type { Offset } from './fake-projection';

/** Look of everything that can be dragged on an area map. */
export const HANDLE_CLASS =
  'pointer-events-auto touch-none fill-background cursor-move outline-none focus-visible:stroke-ring focus-visible:fill-accent';
export const LABEL_CLASS =
  'fill-foreground pointer-events-none text-xs font-semibold [paint-order:stroke] stroke-background stroke-3';
export const ARROWS: Record<string, Offset> = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 }
};
/** An area opens at about this many units (pixels) from the store to its farthest corner. */
export const COMFORTABLE = 170;
/** How close to an edge (units) a new corner snaps to it. */
export const SNAP = 9;

/** The tool of one kind, e.g. AreaToolOf<'radius'>. */
export type AreaToolOf<K extends AreaTool['kind']> = Extract<AreaTool, { kind: K }>;

/** Metres from the store to the farthest corner; 3 km while there is no area. */
export const reachOf = (pin: MapPoint, points: MapPoint[] | null): number =>
  Math.max(0, ...(points ?? []).map((point) => metresBetween(pin, point))) || 3000;
