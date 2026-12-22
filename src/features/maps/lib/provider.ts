/**
 * `none` = no map, locations are typed. `fake` = a drawn map for local work and tests.
 * `google` = Google Maps (KAN-268).
 */
export type MapProviderName = 'none' | 'fake' | 'google';

/** What a server page hands to the browser. Never put the server key in here. */
export interface MapConfig {
  provider: MapProviderName;
  /** Only with `google`. The browser key is public by design: Google limits it to our websites. */
  google?: { browserKey: string; mapId: string };
  /** An address can be searched (GET /api/maps/address-search has a provider behind it). */
  addressSearch: boolean;
}

type Env = Record<string, string | undefined>;

/** Google's own id for maps without a style; its pins (advanced markers) need a map id. */
const DEFAULT_MAP_ID = 'DEMO_MAP_ID';

/** Read on the server at request time, so one image works in every environment. */
export function mapConfig(env: Env = process.env): MapConfig {
  const browserKey = env.GOOGLE_MAPS_BROWSER_KEY?.trim();
  if (env.MAP_PROVIDER === 'google' && browserKey) {
    return {
      provider: 'google',
      google: { browserKey, mapId: env.GOOGLE_MAPS_MAP_ID?.trim() || DEFAULT_MAP_ID },
      addressSearch: Boolean(googleServerKey(env))
    };
  }
  // Streets on the fake map are not real, so nobody may place a real store with it.
  if (env.MAP_PROVIDER === 'fake' && env.APP_ENV !== 'production') {
    return { provider: 'fake', addressSearch: true };
  }
  return { provider: 'none', addressSearch: false };
}

/** Secret key for Google web services, limited to the server's IP address. Server only. */
export const googleServerKey = (env: Env = process.env) =>
  env.GOOGLE_MAPS_SERVER_KEY?.trim() || undefined;
