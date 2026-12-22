// The small part of the Google Maps JavaScript API that the pin map uses. Written down here
// instead of adding @types/google.maps, so only google-pin-map.tsx and the loader know Google.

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

export interface GoogleMapsLibraries {
  Map: new (element: HTMLElement, options: GoogleMapOptions) => GoogleMap;
  AdvancedMarkerElement: new (options: {
    map: GoogleMap;
    position: LatLngLiteral;
    title: string;
    gmpDraggable?: boolean;
  }) => AdvancedMarker;
}

export interface GoogleMapsNamespace {
  importLibrary(name: 'maps'): Promise<Pick<GoogleMapsLibraries, 'Map'>>;
  importLibrary(name: 'marker'): Promise<Pick<GoogleMapsLibraries, 'AdvancedMarkerElement'>>;
}
