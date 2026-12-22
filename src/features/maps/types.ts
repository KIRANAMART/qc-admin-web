import type { ComponentType } from 'react';

export interface MapPoint {
  latitude: number;
  longitude: number;
}

export interface PinMapProps {
  /** Name of the map for screen readers, e.g. "Map pin of Whitefield". */
  label: string;
  pin: MapPoint | null;
  /** Where the pin was before it moved, drawn smaller. */
  previousPin?: MapPoint | null;
  /** Where the map opens while there is no pin. */
  centre: MapPoint | null;
  /** Called when the pin is placed or dragged. Leave it out for a map that only shows the pin. */
  onMove?: (point: MapPoint) => void;
  invalid?: boolean;
  describedBy?: string;
  /** The map could not load; the screen then falls back to typed numbers. */
  onFail: () => void;
}

/**
 * One map provider. Screens only know this shape, so another provider (Google Maps in KAN-268)
 * is one new file plus one line in map-adapter-provider.tsx.
 */
export interface MapAdapter {
  PinMap: ComponentType<PinMapProps>;
}
