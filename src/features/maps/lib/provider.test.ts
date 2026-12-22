import { describe, expect, it } from 'vitest';
import { addressSearchProvider } from './address-search';
import { mapConfig } from './provider';

const google = { MAP_PROVIDER: 'google', GOOGLE_MAPS_BROWSER_KEY: 'browser-key' };

describe('mapConfig', () => {
  it('without settings there is no map and no search', () => {
    expect(mapConfig({})).toEqual({ provider: 'none', addressSearch: false });
    expect(addressSearchProvider({})).toBeNull();
  });

  it('never uses the fake map in production', () => {
    expect(mapConfig({ MAP_PROVIDER: 'fake', APP_ENV: 'local' }).provider).toBe('fake');
    expect(mapConfig({ MAP_PROVIDER: 'fake', APP_ENV: 'production' }).provider).toBe('none');
    expect(addressSearchProvider({ MAP_PROVIDER: 'fake', APP_ENV: 'production' })).toBeNull();
  });

  it('google needs the browser key; without it locations are typed', () => {
    expect(mapConfig({ MAP_PROVIDER: 'google', GOOGLE_MAPS_SERVER_KEY: 's' })).toEqual({
      provider: 'none',
      addressSearch: false
    });
    expect(mapConfig({ ...google, GOOGLE_MAPS_MAP_ID: 'abc' })).toEqual({
      provider: 'google',
      google: { browserKey: 'browser-key', mapId: 'abc' },
      addressSearch: false
    });
  });

  it('the server key switches the search on and never reaches the browser', () => {
    const env = { ...google, GOOGLE_MAPS_SERVER_KEY: 'server-secret' };
    expect(mapConfig(env).addressSearch).toBe(true);
    expect(JSON.stringify(mapConfig(env))).not.toContain('server-secret');
    expect(addressSearchProvider(env)).not.toBeNull();
    expect(addressSearchProvider(google)).toBeNull();
  });
});
