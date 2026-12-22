'use client';

import { useEffect, useEffectEvent, useRef, useState, type RefObject } from 'react';
import { loadGoogleMaps, onGoogleMapsRefused } from '../lib/google-loader';
import {
  toMapPoint,
  type GoogleMap,
  type GoogleMapsLibraries,
  type LatLngLiteral
} from '../lib/google-maps-types';
import type { MapConfig } from '../lib/provider';
import type { MapPoint } from '../types';

const INDIA: LatLngLiteral = { lat: 22.5, lng: 79 };
const ZOOM_COUNTRY = 4;

export interface ReadyGoogleMap {
  map: GoogleMap;
  libraries: GoogleMapsLibraries;
}

/** Loads Google Maps and draws one map in the box of the returned ref; null until it is there. */
export function useGoogleMap(
  config: NonNullable<MapConfig['google']>,
  {
    onFail,
    onClick,
    mapTypes = false
  }: {
    onFail: () => void;
    onClick?: (point: MapPoint) => void;
    /** Offer the satellite view: it helps to find a door. */
    mapTypes?: boolean;
  }
): [RefObject<HTMLDivElement | null>, ReadyGoogleMap | null] {
  const boxRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState<ReadyGoogleMap | null>(null);
  const click = useEffectEvent((point: MapPoint) => onClick?.(point));
  const fail = useEffectEvent(() => onFail());

  useEffect(() => {
    let shown = true;
    const stopListening = onGoogleMapsRefused(() => fail());
    loadGoogleMaps(config.browserKey).then(
      (libraries) => {
        if (!shown || !boxRef.current) return;
        const map = new libraries.Map(boxRef.current, {
          mapId: config.mapId,
          center: INDIA,
          zoom: ZOOM_COUNTRY,
          // One finger scrolls the page, two fingers move the map.
          gestureHandling: 'cooperative',
          clickableIcons: false,
          fullscreenControl: false,
          streetViewControl: false,
          mapTypeControl: mapTypes
        });
        map.addListener('click', ({ latLng }) => latLng && click(toMapPoint(latLng.toJSON())));
        setReady({ map, libraries });
      },
      () => shown && fail()
    );
    return () => {
      shown = false;
      stopListening();
    };
  }, [config.browserKey, config.mapId, mapTypes]);

  return [boxRef, ready];
}
