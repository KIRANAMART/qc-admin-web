// The small part of the Google Maps JavaScript API that the maps use. Written down here
// instead of adding @types/google.maps, so only the google-* files and the loader know Google.

import type { MapPoint } from '../types';

export interface LatLngLiteral {
  lat: number;
  lng: number;
}

// 6 decimals is 10 cm, as the backend saves it.
export const toMapPoint = ({ lat, lng }: LatLngLiteral): MapPoint => ({
  latitude: Number(lat.toFixed(6)),
  longitude: Number(lng.toFixed(6))
});

export const toLatLng = ({ latitude, longitude }: MapPoint): LatLngLiteral => ({
  lat: latitude,
  lng: longitude
});

export interface LatLngBoundsLiteral {
  north: number;
  south: number;
  east: number;
  west: number;
}

export interface GoogleMap {
  fitBounds(bounds: LatLngBoundsLiteral, padding?: number): void;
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

export interface GoogleCircle {
  /** Null takes the circle off the map. */
  setMap(map: GoogleMap | null): void;
}

export interface GoogleCircleOptions {
  map: GoogleMap;
  center: LatLngLiteral;
  /** Metres. */
  radius: number;
  strokeColor: string;
  strokeOpacity: number;
  strokeWeight: number;
  fillColor: string;
  fillOpacity: number;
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
  Circle: new (options: GoogleCircleOptions) => GoogleCircle;
  Map: new (element: HTMLElement, options: GoogleMapOptions) => GoogleMap;
  AdvancedMarkerElement: new (options: {
    map: GoogleMap;
    position: LatLngLiteral;
    title: string;
    gmpDraggable?: boolean;
  }) => AdvancedMarker;
}

export interface GoogleMapsNamespace {
  importLibrary(name: 'maps'): Promise<Pick<GoogleMapsLibraries, 'Map' | 'Circle' | 'OverlayView'>>;
  importLibrary(name: 'marker'): Promise<Pick<GoogleMapsLibraries, 'AdvancedMarkerElement'>>;
}
