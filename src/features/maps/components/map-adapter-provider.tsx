'use client';

import { createContext, useContext, type ReactNode } from 'react';
import type { MapProviderName } from '../lib/provider';
import type { MapAdapter } from '../types';
import { FakePinMap } from './fake-pin-map';

const ADAPTERS: Record<MapProviderName, MapAdapter | null> = {
  none: null,
  fake: { PinMap: FakePinMap }
  // KAN-268: google: { PinMap: GooglePinMap }
};

const MapAdapterContext = createContext<MapAdapter | null>(null);

/** Server pages pass `provider={mapProviderName()}`; tests can pass their own `adapter`. */
export function MapAdapterProvider({
  provider = 'none',
  adapter,
  children
}: {
  provider?: MapProviderName;
  adapter?: MapAdapter;
  children: ReactNode;
}) {
  return <MapAdapterContext value={adapter ?? ADAPTERS[provider]}>{children}</MapAdapterContext>;
}

/** The map to draw, or null when there is none and locations are typed. */
export const useMapAdapter = () => useContext(MapAdapterContext);
