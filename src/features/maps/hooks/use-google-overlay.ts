import { useEffect, useState } from 'react';
import type { GoogleMap, GoogleMapsLibraries, LatLngLiteral } from '../lib/google-maps-types';
import { fromPlane } from '../lib/local-plane';
import type { MapPoint } from '../types';

export interface MapOverlay {
  /** Put React content here with a portal; its top left corner is the anchor. */
  container: HTMLElement;
  /** Metres per pixel at the anchor, at the current zoom. */
  scale: number;
}

export const toLatLng = ({ latitude, longitude }: MapPoint): LatLngLiteral => ({
  lat: latitude,
  lng: longitude
});
const RULER_METRES = 1000;

/** A box over a Google map that stays on one point while the map moves and zooms. */
export function useGoogleOverlay(
  ready: { map: GoogleMap; libraries: GoogleMapsLibraries } | null,
  { latitude, longitude }: MapPoint
): MapOverlay | null {
  const [placed, setPlaced] = useState<MapOverlay | null>(null);

  useEffect(() => {
    if (!ready) return;
    const { OverlayView } = ready.libraries;
    const anchor = { latitude, longitude };
    const rulerEnd = fromPlane(anchor, [RULER_METRES, 0]);

    // Google stops events on the outer box, after React has seen them on the inner one.
    const outer = document.createElement('div');
    outer.style.position = 'absolute';
    const container = document.createElement('div');
    outer.append(container);
    OverlayView.preventMapHitsAndGesturesFrom(outer);
    // Arrow keys on a handle move the handle, not the map. Others (Escape) go on to the screen.
    outer.addEventListener('keydown', (event) => {
      if (event.key.startsWith('Arrow')) event.stopPropagation();
    });

    const overlay = new OverlayView();
    overlay.onAdd = () => overlay.getPanes()?.overlayMouseTarget.append(outer);
    overlay.draw = () => {
      const projection = overlay.getProjection();
      const from = projection?.fromLatLngToDivPixel(toLatLng(anchor));
      const to = projection?.fromLatLngToDivPixel(toLatLng(rulerEnd));
      if (!from || !to) return;
      outer.style.left = `${from.x}px`;
      outer.style.top = `${from.y}px`;
      const scale = RULER_METRES / (to.x - from.x);
      setPlaced((last) => (last?.scale === scale ? last : { container, scale }));
    };
    overlay.onRemove = () => outer.remove();
    overlay.setMap(ready.map);
    return () => {
      overlay.setMap(null);
      setPlaced(null);
    };
  }, [ready, latitude, longitude]);

  return placed;
}
