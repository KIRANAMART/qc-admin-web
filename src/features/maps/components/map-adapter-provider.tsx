'use client';

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { MapConfig } from '../lib/provider';
import type { MapAdapter, PinMapProps } from '../types';
import { FakePinMap } from './fake-pin-map';
import { GooglePinMap } from './google-pin-map';

interface MapTools {
  adapter: MapAdapter | null;
  addressSearch: boolean;
}

const NO_MAP: MapConfig = { provider: 'none', addressSearch: false };
const MapContext = createContext<MapTools>({ adapter: null, addressSearch: false });

function adapterFor({ provider, google }: MapConfig): MapAdapter | null {
  if (provider === 'fake') return { PinMap: FakePinMap };
  if (provider === 'google' && google) {
    return { PinMap: (props: PinMapProps) => <GooglePinMap {...props} config={google} /> };
  }
  return null;
}

/** Server pages pass `config={mapConfig()}`; tests can pass their own `adapter`. */
export function MapAdapterProvider({
  config = NO_MAP,
  adapter,
  children
}: {
  config?: MapConfig;
  adapter?: MapAdapter;
  children: ReactNode;
}) {
  // Kept between renders: a new adapter would throw the map away and load it again.
  const [initial] = useState(config);
  const tools = useMemo(
    () => ({ adapter: adapter ?? adapterFor(initial), addressSearch: initial.addressSearch }),
    [adapter, initial]
  );
  return <MapContext value={tools}>{children}</MapContext>;
}

/** The map to draw, or null when there is none and locations are typed. */
export const useMapAdapter = () => useContext(MapContext).adapter;

/** Whether <AddressSearch> has something to ask. */
export const useCanSearchAddress = () => useContext(MapContext).addressSearch;
