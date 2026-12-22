import { describe, expect, it, vi } from 'vitest';
import { googleAddressSearch } from './google';

const KEY = 'server-secret';
const part = (long_name: string, ...types: string[]) => ({ long_name, short_name: '', types });
const hit = (over: object = {}) => ({
  place_id: 'p1',
  formatted_address: 'ITPL Main Rd, Whitefield, Bengaluru, Karnataka 560066, India',
  types: ['route'],
  geometry: { location: { lat: 12.96981234, lng: 77.7500001 }, location_type: 'GEOMETRIC_CENTER' },
  address_components: [
    part('ITPL Main Road', 'route'),
    part('Pattandur Agrahara', 'political', 'sublocality', 'sublocality_level_2'),
    part('Whitefield', 'political', 'sublocality', 'sublocality_level_1'),
    part('Bengaluru', 'locality', 'political'),
    part('560066', 'postal_code')
  ],
  ...over
});
const answering = (body: unknown) => vi.fn<typeof fetch>(async () => Response.json(body));
const search = (fetchFn: typeof fetch) =>
  googleAddressSearch(KEY, fetchFn).search('ITPL', { latitude: 12.9716, longitude: 77.5946 });

describe('googleAddressSearch', () => {
  it('asks for places in India near the city and reads point, area and pincode', async () => {
    const fetchFn = answering({ status: 'OK', results: [hit()] });
    expect(await search(fetchFn)).toEqual([
      {
        id: 'p1',
        address: 'ITPL Main Rd, Whitefield, Bengaluru, Karnataka 560066, India',
        point: { latitude: 12.969812, longitude: 77.75 },
        area: 'Whitefield',
        pincode: '560066'
      }
    ]);
    const query = new URL(String(fetchFn.mock.calls[0]![0])).searchParams;
    expect(Object.fromEntries(query)).toEqual({
      address: 'ITPL',
      components: 'country:IN',
      region: 'in',
      language: 'en',
      bounds: '12.5216,77.1446|13.4216,78.0446',
      key: KEY
    });
  });

  it('"India" or a whole state is not a found address; missing parts are null', async () => {
    const results = [
      hit({ types: ['country', 'political'] }),
      hit({ types: ['administrative_area_level_1', 'political'] }),
      hit({ place_id: 'p2', address_components: [] })
    ];
    const places = await search(answering({ status: 'OK', results }));
    expect(places).toMatchObject([{ id: 'p2', area: null, pincode: null }]);
    expect(await search(answering({ status: 'ZERO_RESULTS', results: [] }))).toEqual([]);
  });

  it('a refused key is an error with the reason of Google', async () => {
    const refused = answering({ status: 'REQUEST_DENIED', error_message: 'IP', results: [] });
    await expect(search(refused)).rejects.toThrow('REQUEST_DENIED IP');
    await expect(search(answering('<html>'))).rejects.toThrow('unexpected answer');
  });

  it('the key is never in an error message', async () => {
    const failing = vi.fn<typeof fetch>(async (url) => {
      throw new TypeError(`fetch failed: ${String(url)}`);
    });
    const error = await search(failing).catch((e: unknown) => e);
    expect(String(error)).toContain('no answer');
    expect(String(error)).not.toContain(KEY);
  });
});
