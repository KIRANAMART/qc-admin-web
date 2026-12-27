// The small part of the Google Maps JavaScript API that our maps use. Written down here
// instead of adding @types/google.maps, so only the google-* files and the loader know Google.

export interface LatLngLiteral {
  lat: number;
  lng: number;
}

export interface GoogleMap {
  setCenter(point: LatLngLiteral): void;
  setZoom(zoom: number): void;
  addListener(
    event: 'click',
    listener: (event: { latLng: { toJSON(): LatLngLiteral } | null }) => void
  ): unknown;
}

export interface GoogleMapOptions {
  mapId: string;
  center: LatLngLiteral;
  zoom: number;
  gestureHandling: 'cooperative';
  clickableIcons: boolean;
  fullscreenControl: boolean;
  streetViewControl: boolean;
  mapTypeControl: boolean;
}

/** A custom element: it fires DOM events such as `gmp-dragend`. */
export interface AdvancedMarker extends HTMLElement {
  map: GoogleMap | null;
  position: LatLngLiteral | null;
  gmpDraggable: boolean;
}

/** Our own HTML on the map; it moves with the map. The functions are ours, Google calls them. */
export interface GoogleOverlay {
  onAdd: () => void;
  /** The map was zoomed or moved: put everything in its place again. */
  draw: () => void;
  onRemove: () => void;
  setMap(map: GoogleMap | null): void;
  getPanes(): { overlayMouseTarget: Element } | null;
  getProjection(): {
    fromLatLngToDivPixel(point: LatLngLiteral): { x: number; y: number } | null;
  } | null;
}

export interface GoogleMapsLibraries {
  OverlayView: {
    new (): GoogleOverlay;
    /** Clicks and drags on the element are not for the map under it. */
    preventMapHitsAndGesturesFrom(element: Element): void;
  };
  Map: new (element: HTMLElement, options: GoogleMapOptions) => GoogleMap;
  AdvancedMarkerElement: new (options: {
    map: GoogleMap;
    position: LatLngLiteral;
    title: string;
    gmpDraggable?: boolean;
  }) => AdvancedMarker;
}

export interface GoogleMapsNamespace {
  importLibrary(name: 'maps'): Promise<Pick<GoogleMapsLibraries, 'Map' | 'OverlayView'>>;
  importLibrary(name: 'marker'): Promise<Pick<GoogleMapsLibraries, 'AdvancedMarkerElement'>>;
}
