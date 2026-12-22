import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from './route';

const getCurrentUser = vi.hoisted(() => vi.fn());
vi.mock('@/lib/auth/session', () => ({ getCurrentUser }));

let users = 0;
/** A new id every time: the limit counts per user. */
const signIn = (...permissions: string[]) =>
  getCurrentUser.mockResolvedValue({ id: `u${++users}`, permissions });
const get = (query: string) =>
  GET(
    new Request(`http://x/api/maps/address-search?${query}`, { headers: { 'x-request-id': 'r1' } })
  );

describe('GET /api/maps/address-search', () => {
  beforeEach(() => vi.stubEnv('MAP_PROVIDER', 'fake'));
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('needs a session and the right to add or edit stores', async () => {
    getCurrentUser.mockResolvedValue(null);
    expect((await get('q=whitefield')).status).toBe(401);
    signIn('stores.list.view');
    expect((await get('q=whitefield')).status).toBe(403);
    for (const permission of ['stores.list.create', 'stores.list.edit']) {
      signIn(permission);
      expect((await get('q=whitefield')).status).toBe(200);
    }
  });

  it('answers with places, and 400 for a too short question', async () => {
    signIn('*');
    const response = await get('q=whitefield&lat=12.97&lng=77.59');
    expect((await response.json()).data).toMatchObject([{ area: 'Whitefield', pincode: '560066' }]);
    expect((await get('q=ab')).status).toBe(400);
    expect((await get('')).status).toBe(400);
  });

  it('404 while no provider is set', async () => {
    vi.stubEnv('MAP_PROVIDER', '');
    signIn('*');
    expect((await get('q=whitefield')).status).toBe(404);
  });

  it('stops after 20 searches a minute', async () => {
    signIn('*');
    for (let i = 0; i < 20; i += 1) expect((await get('q=whitefield')).status).toBe(200);
    const response = await get('q=whitefield');
    expect(response.status).toBe(429);
    expect(Number(response.headers.get('retry-after'))).toBeGreaterThan(0);
  });

  it('a problem at Google is a 502 with our own words; the reason goes to the log', async () => {
    vi.stubEnv('MAP_PROVIDER', 'google');
    vi.stubEnv('GOOGLE_MAPS_BROWSER_KEY', 'b');
    vi.stubEnv('GOOGLE_MAPS_SERVER_KEY', 'server-secret');
    const answer = { status: 'REQUEST_DENIED', error_message: 'not allowed', results: [] };
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json(answer))
    );
    const log = vi.spyOn(console, 'error').mockReturnValue();
    signIn('*');
    const response = await get('q=whitefield');
    expect(response.status).toBe(502);
    expect(await response.json()).toMatchObject({
      code: 'ADDRESS_SEARCH_UNAVAILABLE',
      request_id: 'r1'
    });
    expect(JSON.stringify(log.mock.calls)).toContain('REQUEST_DENIED');
    expect(JSON.stringify(log.mock.calls)).not.toContain('server-secret');
  });
});
