'use client';

import { useEffect, useRef, type KeyboardEvent } from 'react';
import { cn } from '@/lib/utils';
import { useGoogleMap } from '../hooks/use-google-map';
import { moveByKey } from '../lib/arrow-keys';
import type { MapConfig } from '../lib/provider';
import type { MapPoint, PinMapProps } from '../types';
import { GoogleMarker } from './google-marker';

const ZOOM = { city: 12, pin: 17 };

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
  /** The last place the user put the pin on this map: no need to move the map there. */
  const placedHere = useRef<MapPoint | null>(null);
  const editable = onMove !== undefined;
  const hasPlace = Boolean(pin ?? centre);

  const place = (point: MapPoint) => {
    placedHere.current = point;
    onMove?.(point);
  };
  // Without a city the map shows all of India, where a click means nothing.
  const click = (point: MapPoint) => hasPlace && place(point);
  const [boxRef, ready] = useGoogleMap(config, { onFail, onClick: click, mapTypes: true });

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
      {ready && previousPin && <GoogleMarker {...ready} point={previousPin} title='Old pin' chip />}
      {ready && pin && (
        <GoogleMarker {...ready} point={pin} title='Pin' onDrop={editable ? place : undefined} />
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
