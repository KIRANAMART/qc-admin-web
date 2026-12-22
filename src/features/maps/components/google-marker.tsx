'use client';

import { useEffect, useEffectEvent, useRef } from 'react';
import { toMapPoint } from '../lib/google-maps-types';
import type { AdvancedMarker, GoogleMap, GoogleMapsLibraries } from '../lib/google-maps-types';
import type { MapPoint } from '../types';

/** One marker on the map, in step with a point. With `onDrop` it can be dragged. */
export function GoogleMarker({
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
      if (created.position) drop(toMapPoint(created.position));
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
