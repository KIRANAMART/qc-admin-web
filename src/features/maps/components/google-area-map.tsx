'use client';

import { useEffect } from 'react';
import { useGoogleMap, type ReadyGoogleMap } from '../hooks/use-google-map';
import { areaBounds } from '../lib/area-bounds';
import type { MapConfig } from '../lib/provider';
import type { AreaMapProps, MapArea } from '../types';
import { GoogleMarker } from './google-marker';

const PADDING = 16;

/** Google Maps with a circle around each place (MAP_PROVIDER=google, KAN-319). Read only. */
export function GoogleAreaMap({
  config,
  label,
  areas,
  onFail
}: AreaMapProps & { config: NonNullable<MapConfig['google']> }) {
  const [boxRef, ready] = useGoogleMap(config, { onFail });

  // The four sides as text: the map moves only when the areas really change.
  const bounds = JSON.stringify(areaBounds(areas));
  useEffect(() => {
    ready?.map.fitBounds(JSON.parse(bounds), PADDING);
  }, [ready, bounds]);

  return (
    <div
      role='group'
      aria-label={label}
      className='bg-muted relative h-64 w-full overflow-hidden rounded-lg border md:h-80'
    >
      <div ref={boxRef} className='size-full' />
      {ready && areas.map((area) => <Area key={area.id} ready={ready} area={area} />)}
      {!ready && (
        <span
          role='status'
          className='text-muted-foreground absolute inset-0 grid place-items-center text-sm'
        >
          Loading map…
        </span>
      )}
    </div>
  );
}

/** Google needs a colour value, so the token is read from the page. */
const tokenColour = (token: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(token).trim();

function Area({
  ready: { map, libraries },
  area: { point, radiusKm, active, label }
}: {
  ready: ReadyGoogleMap;
  area: MapArea;
}) {
  const { latitude: lat, longitude: lng } = point;
  useEffect(() => {
    const colour = tokenColour(active ? '--primary' : '--muted-foreground');
    const circle = new libraries.Circle({
      map,
      center: { lat, lng },
      radius: radiusKm * 1000,
      strokeColor: colour,
      strokeOpacity: 1,
      strokeWeight: 2,
      fillColor: colour,
      fillOpacity: 0.15
    });
    return () => circle.setMap(null);
  }, [map, libraries, lat, lng, radiusKm, active]);

  return <GoogleMarker map={map} libraries={libraries} point={point} title={label} chip />;
}
