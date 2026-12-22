// Google Geocoding API (KAN-268), called from our server with the secret server key.
// https://developers.google.com/maps/documentation/geocoding/requests-geocoding
// v3 on purpose: v4 is still in Preview (Dec 2026) and can't limit results to India.
import { z } from 'zod';
import type { FoundPlace, MapPoint } from '../../types';
import { AddressSearchError, MAX_RESULTS, type AddressSearchProvider } from './types';

const ENDPOINT = 'https://maps.googleapis.com/maps/api/geocode/json';
const TIMEOUT_MS = 5_000;
/** Half a side of the box around the city centre, about 50 km. Hits inside it come first. */
const NEAR_DEGREES = 0.45;
/** "India" or a whole state is Google's way of saying it did not find the address. */
const TOO_WIDE = ['country', 'administrative_area_level_1'];
/** What people in Indian cities call the area, best first. */
const AREA_TYPES = ['sublocality_level_1', 'sublocality', 'neighborhood'];

const answerSchema = z.object({
  status: z.string(),
  error_message: z.string().optional(),
  results: z.array(
    z.object({
      place_id: z.string(),
      formatted_address: z.string(),
      types: z.array(z.string()),
      geometry: z.object({ location: z.object({ lat: z.number(), lng: z.number() }) }),
      address_components: z.array(z.object({ long_name: z.string(), types: z.array(z.string()) }))
    })
  )
});
type GoogleResult = z.infer<typeof answerSchema>['results'][number];

export function googleAddressSearch(
  serverKey: string,
  fetchFn: typeof fetch = fetch
): AddressSearchProvider {
  return {
    async search(query, near) {
      const url = new URL(ENDPOINT);
      url.search = new URLSearchParams({
        address: query,
        components: 'country:IN',
        region: 'in',
        language: 'en',
        ...(near && { bounds: boxAround(near) }),
        key: serverKey
      }).toString();

      let body: unknown;
      try {
        const response = await fetchFn(url, {
          cache: 'no-store',
          signal: AbortSignal.timeout(TIMEOUT_MS)
        });
        body = await response.json();
      } catch (error) {
        // Only the kind of error: the full one can hold the URL, and the URL holds the key.
        throw new AddressSearchError(`no answer (${error instanceof Error ? error.name : '?'})`);
      }

      const answer = answerSchema.safeParse(body);
      if (!answer.success) throw new AddressSearchError('unexpected answer');
      const { status, error_message, results } = answer.data;
      if (status !== 'OK' && status !== 'ZERO_RESULTS') {
        throw new AddressSearchError(`${status} ${error_message ?? ''}`.trim());
      }
      return results
        .filter((result) => !result.types.some((type) => TOO_WIDE.includes(type)))
        .slice(0, MAX_RESULTS)
        .map(toPlace);
    }
  };
}

const boxAround = ({ latitude, longitude }: MapPoint) =>
  [-NEAR_DEGREES, NEAR_DEGREES]
    .map((d) => `${(latitude + d).toFixed(4)},${(longitude + d).toFixed(4)}`)
    .join('|');

function toPlace(result: GoogleResult): FoundPlace {
  const part = (type: string) =>
    result.address_components.find((component) => component.types.includes(type))?.long_name;
  const pincode = part('postal_code')?.replace(/\s/g, '') ?? '';
  const { lat, lng } = result.geometry.location;
  return {
    id: result.place_id,
    address: result.formatted_address,
    point: { latitude: Number(lat.toFixed(6)), longitude: Number(lng.toFixed(6)) },
    area: AREA_TYPES.map(part).find(Boolean) ?? null,
    pincode: /^[1-9]\d{5}$/.test(pincode) ? pincode : null
  };
}
