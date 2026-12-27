'use client';

import { useEffect, useEffectEvent, useRef, useState, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';
import { toLatLng, useGoogleOverlay } from '../hooks/use-google-overlay';
import { reachOf, SNAP } from '../lib/area-drawing';
import { toPoint } from '../lib/fake-projection';
import { loadGoogleMaps, onGoogleMapsRefused } from '../lib/google-loader';
import type { GoogleMap, GoogleMapsLibraries, LatLngLiteral } from '../lib/google-maps-types';
import type { MapConfig } from '../lib/provider';
import type { AreaMapProps, MapPoint } from '../types';
import { AreaDrawing, type Dragging } from './area-drawing';

/** Metres per pixel at the equator on zoom 0 of a web map. */
const ZOOM_0 = 156_543;

/** How much of the half height of the map an area may take. */
const FILL = 0.92;

/** The closest whole zoom where the whole area is visible. */
const zoomFor = ({ latitude }: MapPoint, metres: number, mapHeight: number) =>
  Math.floor(
    Math.log2((ZOOM_0 * Math.cos((latitude * Math.PI) / 180) * (mapHeight / 2) * FILL) / metres)
  );

const toMapPoint = ({ lat, lng }: LatLngLiteral): MapPoint => ({ latitude: lat, longitude: lng });

/** Google Maps with the service area drawn over it (MAP_PROVIDER=google, KAN-265). */
export function GoogleAreaMap({
  config,
  label,
  hint,
  onFail,
  ...drawing
}: AreaMapProps & { config: NonNullable<MapConfig['google']> }) {
  const { pin, area, savedArea, overlaps, invalid, tool } = drawing;
  const boxRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState<{ map: GoogleMap; libraries: GoogleMapsLibraries } | null>(
    null
  );
  const [dragging, setDragging] = useState<Dragging>(null);
  const overlay = useGoogleOverlay(ready, pin);

  const fail = useEffectEvent(() => onFail());
  const farthest = reachOf(pin, area ?? savedArea);
  const view = useEffectEvent(() => ({
    center: toLatLng(pin),
    // A box without a height only exists in unit tests.
    zoom: zoomFor(pin, farthest, boxRef.current?.clientHeight || 480)
  }));
  const click = useEffectEvent((point: MapPoint) => {
    if (tool?.kind === 'draw' && overlay) tool.onAdd(point, SNAP * overlay.scale);
  });

  useEffect(() => {
    let shown = true;
    const stopListening = onGoogleMapsRefused(() => fail());
    loadGoogleMaps(config.browserKey).then(
      (libraries) => {
        if (!shown || !boxRef.current) return;
        const map = new libraries.Map(boxRef.current, {
          mapId: config.mapId,
          ...view(),
          // One finger scrolls the page, two fingers move the map.
          gestureHandling: 'cooperative',
          clickableIcons: false,
          fullscreenControl: false,
          streetViewControl: false,
          mapTypeControl: false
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
  }, [config.browserKey, config.mapId]);

  // A typed radius that doesn't fit zooms out. Not while dragging: the map would run away.
  const shownZoom = useRef<number | null>(null);
  useEffect(() => {
    if (!ready || dragging !== null) return;
    const { center, zoom } = view();
    const { current: shown } = shownZoom;
    if (shown !== null && zoom >= shown) return;
    shownZoom.current = zoom;
    if (shown === null) return; // the map opened like this
    ready.map.setCenter(center);
    ready.map.setZoom(zoom);
  }, [ready, dragging, farthest]);

  function pointOf(event: PointerEvent): MapPoint {
    // The drawing hangs on the store, so its box starts there.
    const store = overlay!.container.getBoundingClientRect();
    return toPoint(
      pin,
      { x: event.clientX - store.left, y: event.clientY - store.top },
      overlay!.scale
    );
  }

  return (
    <div
      role={tool ? 'group' : 'img'}
      aria-label={label}
      className={cn(
        'bg-muted relative h-75 w-full overflow-hidden rounded-lg border md:h-120',
        (invalid || overlaps.length > 0) && 'border-destructive'
      )}
    >
      <div ref={boxRef} className='size-full' />
      {overlay &&
        createPortal(
          <>
            <svg
              data-testid='area-map'
              width='1'
              height='1'
              className='pointer-events-none absolute top-0 left-0 overflow-visible'
            >
              <AreaDrawing
                {...drawing}
                scale={overlay.scale}
                pointOf={pointOf}
                dragging={dragging}
                onDragging={setDragging}
              />
            </svg>
            <Icons.mapPin
              aria-hidden='true'
              className='fill-background text-foreground pointer-events-none absolute top-0 left-0 size-9 max-w-none -translate-x-1/2 -translate-y-full'
            />
          </>,
          overlay.container
        )}
      {!overlay && (
        <span
          role='status'
          className='text-muted-foreground absolute inset-0 grid place-items-center text-sm'
        >
          Loading map…
        </span>
      )}
      {overlay && hint && (
        <p className='bg-background pointer-events-none absolute inset-x-2 top-2 rounded px-2 py-1.5 text-xs'>
          {hint}
        </p>
      )}
    </div>
  );
}
