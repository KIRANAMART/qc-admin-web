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

/** Another store's area, drawn in grey. */
export interface OtherArea {
  id: string;
  label: string;
  points: MapPoint[];
}

/**
 * What staff can do on the area map right now. `withinMetres` is how close counts as "on it" at the
 * current zoom, so the screen can snap to the edge of another area.
 */
export type AreaTool =
  | {
      kind: 'radius';
      radiusKm: number;
      min: number;
      max: number;
      step: number;
      /** Any distance from the pin; the screen rounds and limits it. */
      onChange: (km: number) => void;
    }
  | {
      kind: 'draw';
      /** The corners so far; the line is still open. */
      points: MapPoint[];
      onAdd: (point: MapPoint, withinMetres: number) => void;
      /** The first corner was clicked again. */
      onClose: () => void;
    }
  | {
      kind: 'edit';
      points: MapPoint[];
      selected: number | null;
      onSelect: (index: number) => void;
      onMove: (index: number, point: MapPoint, withinMetres: number) => void;
      /** A side was clicked: a new corner after `index`. */
      onInsert: (index: number, point: MapPoint) => void;
      onRemove: (index: number) => void;
    };

export interface AreaEditorMapProps {
  /** Name of the map for screen readers. */
  label: string;
  /** The store. */
  pin: MapPoint;
  /** The area as it is now; null while there is none or it is still being drawn. */
  area: MapPoint[] | null;
  /** The saved area, dotted, when it differs. */
  savedArea: MapPoint[] | null;
  others: OtherArea[];
  /** Parts another store already covers, in red. */
  overlaps: MapPoint[][];
  /** The shape itself is wrong, for example its lines cross. */
  invalid: boolean;
  /** Null = the map only shows. */
  tool: AreaTool | null;
  /** Short help over the map. */
  hint?: string;
  /** The map could not load; the screen then falls back to a typed radius. */
  onFail: () => void;
}

/**
 * One map provider (drawn test map, Google Maps). Screens only know this shape, so another provider
 * is three new components plus one line in map-adapter-provider.tsx.
 */
export interface MapAdapter {
  PinMap: ComponentType<PinMapProps>;
  /** Read only: delivery areas (KAN-319). */
  AreaMap: ComponentType<AreaMapProps>;
  /** Draw and change one service area (KAN-265). */
  AreaEditorMap: ComponentType<AreaEditorMapProps>;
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
