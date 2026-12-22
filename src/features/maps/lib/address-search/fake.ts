import type { FoundPlace } from '../../types';
import { MAX_RESULTS, type AddressSearchProvider } from './types';

const place = (
  id: string,
  address: string,
  latitude: number,
  longitude: number,
  area: string | null,
  pincode: string | null
): FoundPlace => ({ id, address, point: { latitude, longitude }, area, pincode });

const PLACES = [
  place(
    'fake-whitefield',
    'ITPL Main Road, Whitefield, Bengaluru, Karnataka 560066, India',
    12.9698,
    77.75,
    'Whitefield',
    '560066'
  ),
  place(
    'fake-indiranagar',
    '100 Feet Road, Indiranagar, Bengaluru, Karnataka 560038, India',
    12.9719,
    77.6412,
    'Indiranagar',
    '560038'
  ),
  place(
    'fake-kothrud',
    'Karve Road, Kothrud, Pune, Maharashtra 411038, India',
    18.5074,
    73.8077,
    'Kothrud',
    '411038'
  ),
  place('fake-kavaratti', 'Kavaratti, Lakshadweep 682555, India', 10.5669, 72.6417, null, '682555')
];

/** A few fixed places for MAP_PROVIDER=fake (local work and tests), without a Google key. */
export const fakeAddressSearch: AddressSearchProvider = {
  search: async (query) => {
    const words = query.toLowerCase().split(/[\s,]+/);
    return PLACES.filter(({ address }) =>
      words.every((word) => address.toLowerCase().includes(word))
    ).slice(0, MAX_RESULTS);
  }
};
