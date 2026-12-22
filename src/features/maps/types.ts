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

/** A circle around a place: where it delivers. */
export interface MapArea {
  id: string;
  /** Shown next to the point, e.g. "JP Nagar, 2.5 km". */
  label: string;
  point: MapPoint;
  radiusKm: number;
  /** False is drawn grey: nobody can order there now. */
  active: boolean;
}

export interface AreaMapProps {
  /** Name of the map for screen readers. */
  label: string;
  /** At least one. The map shows all of them. */
  areas: MapArea[];
  /** The map could not load; the screen then has only its list. */
  onFail: () => void;
}

/**
 * One map provider (drawn test map, Google Maps). Screens only know this shape, so another provider
 * is two new components plus one line in map-adapter-provider.tsx.
 */
export interface MapAdapter {
  PinMap: ComponentType<PinMapProps>;
  /** Read only: delivery areas (KAN-319). */
  AreaMap: ComponentType<AreaMapProps>;
}

/** One hit of the address search. */
export interface FoundPlace {
  id: string;
  /** One line, e.g. "ITPL Main Rd, Whitefield, Bengaluru, Karnataka 560066, India". */
  address: string;
  point: MapPoint;
  /** Locality for the Area field, when the hit has one. */
  area: string | null;
  pincode: string | null;
}
