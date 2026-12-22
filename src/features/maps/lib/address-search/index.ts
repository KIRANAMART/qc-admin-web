import { googleServerKey, mapConfig } from '../provider';
import { fakeAddressSearch } from './fake';
import { googleAddressSearch } from './google';
import type { AddressSearchProvider } from './types';

/** The search that belongs to MAP_PROVIDER, or null when there is none. Server only. */
export function addressSearchProvider(
  env: Record<string, string | undefined> = process.env
): AddressSearchProvider | null {
  const { provider, addressSearch } = mapConfig(env);
  if (!addressSearch) return null;
  const serverKey = googleServerKey(env);
  if (provider === 'google' && serverKey) return googleAddressSearch(serverKey);
  return provider === 'fake' ? fakeAddressSearch : null;
}
