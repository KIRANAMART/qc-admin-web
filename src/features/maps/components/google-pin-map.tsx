'use client';

import { useEffect, useEffectEvent, useRef, useState, type KeyboardEvent } from 'react';
import { cn } from '@/lib/utils';
import { moveByKey } from '../lib/arrow-keys';
import { loadGoogleMaps, onGoogleMapsRefused } from '../lib/google-loader';
import type {
  AdvancedMarker,
  GoogleMap,
  GoogleMapsLibraries,
  LatLngLiteral
} from '../lib/google-maps-types';
import type { MapConfig } from '../lib/provider';
import type { MapPoint, PinMapProps } from '../types';

const INDIA: LatLngLiteral = { lat: 22.5, lng: 79 };
const ZOOM = { country: 4, city: 12, pin: 17 };

// 6 decimals is 10 cm, as the backend saves it.
const toPoint = ({ lat, lng }: LatLngLiteral): MapPoint => ({
  latitude: Number(lat.toFixed(6)),
  longitude: Number(lng.toFixed(6))
});

/** Google Maps with one pin (MAP_PROVIDER=google, KAN-268). Click or drag to place it. */
export function GooglePinMap({
  config,
  label,
  pin,
  previousPin,
  centre,
  onMove,
  invalid,
  describedBy,
  onFail
}: PinMapProps & { config: NonNullable<MapConfig['google']> }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState<{ map: GoogleMap; libraries: GoogleMapsLibraries } | null>(
    null
  );
  /** The last place the user put the pin on this map: no need to move the map there. */
  const placedHere = useRef<MapPoint | null>(null);
  const editable = onMove !== undefined;
  const hasPlace = Boolean(pin ?? centre);

  const place = (point: MapPoint) => {
    placedHere.current = point;
    onMove?.(point);
  };
  // Without a city the map shows all of India, where a click means nothing.
  const click = useEffectEvent((point: MapPoint) => hasPlace && place(point));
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
          zoom: ZOOM.country,
          // One finger scrolls the page, two fingers move the map.
          gestureHandling: 'cooperative',
          clickableIcons: false,
          fullscreenControl: false,
          streetViewControl: false,
          // Satellite view helps to find the pickup door.
          mapTypeControl: true
        });
        map.addListener('click', ({ latLng }) => latLng && click(toPoint(latLng.toJSON())));
        setReady({ map, libraries });
      },
      () => shown && fail()
    );
    return () => {
      shown = false;
      stopListening();
    };
  }, [config.browserKey, config.mapId]);

  // Show the pin, or the city while there is no pin.
  const [lat, lng] = [(pin ?? centre)?.latitude, (pin ?? centre)?.longitude];
  const zoom = pin ? ZOOM.pin : ZOOM.city;
  useEffect(() => {
    if (!ready || lat === undefined || lng === undefined) return;
    const { current: own } = placedHere;
    if (own?.latitude === lat && own.longitude === lng) return;
    ready.map.setCenter({ lat, lng });
    ready.map.setZoom(zoom);
  }, [ready, lat, lng, zoom]);

  const onKeyDown = (event: KeyboardEvent) => {
    const marker = (event.target as Element).closest('gmp-advanced-marker');
    // While Google's own keyboard dragging runs (Alt + Space), the arrow keys are Google's.
    if (!pin || !editable || !marker || marker.getAttribute('aria-grabbed') === 'true') return;
    const next = moveByKey(pin, event.key);
    if (!next) return;
    event.preventDefault();
    event.stopPropagation();
    place(next);
  };

  return (
    <div
      role='group'
      aria-label={label}
      aria-describedby={describedBy}
      onKeyDownCapture={onKeyDown}
      className={cn(
        'bg-muted relative h-60 w-full overflow-hidden rounded-lg border md:h-72',
        // The form locks its fields while it saves.
        'in-disabled:pointer-events-none in-disabled:opacity-60',
        invalid && 'border-destructive'
      )}
    >
      <div ref={boxRef} className='size-full' />
      {ready && previousPin && <Marker {...ready} point={previousPin} title='Old pin' chip />}
      {ready && pin && (
        <Marker {...ready} point={pin} title='Pin' onDrop={editable ? place : undefined} />
      )}
      {!ready && (
        <span
          role='status'
          className='text-muted-foreground absolute inset-0 grid place-items-center text-sm'
        >
          Loading map…
        </span>
      )}
      {ready && editable && !pin && (
        <span className='bg-background pointer-events-none absolute inset-x-2 top-14 rounded px-2 py-1.5 text-xs'>
          {centre ? 'Tap the map to place the pin' : 'Pick a city first'}
        </span>
      )}
    </div>
  );
}

/** One marker on the map, in step with a point. With `onDrop` it can be dragged. */
function Marker({
  map,
  libraries,
  point,
  title,
  chip = false,
  onDrop
}: {
  map: GoogleMap;
  libraries: GoogleMapsLibraries;
  point: MapPoint;
  title: string;
  /** Draw the title as a small chip instead of Google's pin, so two pins are not mixed up. */
  chip?: boolean;
  onDrop?: (point: MapPoint) => void;
}) {
  const markerRef = useRef<AdvancedMarker | null>(null);
  const gmpDraggable = onDrop !== undefined;
  const { latitude: lat, longitude: lng } = point;
  const drop = useEffectEvent((dropped: MapPoint) => onDrop?.(dropped));
  const start = useEffectEvent(() => ({ lat, lng }));

  useEffect(() => {
    const created = new libraries.AdvancedMarkerElement({
      map,
      position: start(),
      title,
      gmpDraggable
    });
    created.addEventListener('gmp-dragend', () => {
      if (created.position) drop(toPoint(created.position));
    });
    if (chip) {
      const label = document.createElement('span');
      label.className =
        'bg-background text-foreground border-muted-foreground rounded-full border-2 px-2 text-xs';
      label.textContent = title;
      created.append(label);
    }
    markerRef.current = created;
    return () => {
      created.map = null;
    };
  }, [map, libraries, title, gmpDraggable, chip]);

  useEffect(() => {
    if (markerRef.current) markerRef.current.position = { lat, lng };
  }, [lat, lng]);

  return null;
}
