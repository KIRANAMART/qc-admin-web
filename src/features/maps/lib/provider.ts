/** `none` = no map yet, locations are typed. `fake` = a drawn map for local work and tests. */
export type MapProviderName = 'none' | 'fake';

/** MAP_PROVIDER, read on the server at request time so one image works in every environment. */
export function mapProviderName(
  env: Record<string, string | undefined> = process.env
): MapProviderName {
  // Streets on the fake map are not real, so nobody may place a real store with it.
  return env.MAP_PROVIDER === 'fake' && env.APP_ENV !== 'production' ? 'fake' : 'none';
}
