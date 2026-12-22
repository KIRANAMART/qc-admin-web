import type { FoundPlace, MapPoint } from '../../types';

/** Finds addresses in India, best match first. Runs on the server only. */
export interface AddressSearchProvider {
  search(query: string, near: MapPoint | null): Promise<FoundPlace[]>;
}

/** The provider did not answer or refused us. `message` is for the server log, never for the screen. */
export class AddressSearchError extends Error {
  override name = 'AddressSearchError';
}

export const MAX_RESULTS = 5;
