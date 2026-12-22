'use client';

import { useState } from 'react';
import { useMapAdapter } from '@/features/maps/components/map-adapter-provider';
import { toMapArea } from '../lib/map-areas';
import type { VendorLocation } from '../types';

/** The pin with its delivery radius, or only the pin. Nothing without a map provider. */
export function LocationMap({ location }: { location: VendorLocation }) {
  const adapter = useMapAdapter();
  const [failed, setFailed] = useState(false);
  if (!adapter || failed) return null;
  const area = toMapArea(location);
  const onFail = () => setFailed(true);
  return area ? (
    <adapter.AreaMap label={`Map of ${location.name}`} areas={[area]} onFail={onFail} />
  ) : (
    <adapter.PinMap
      label={`Map pin of ${location.name}`}
      pin={location}
      centre={null}
      onFail={onFail}
    />
  );
}
