import type { FeeKind, PlaceFees } from '../../types';

export const ALL_CITIES = 'All cities';

/** "All cities", "Bengaluru", "Indiranagar, BLR-01". */
export const placeName = ({ scope_type: type, name, code }: PlaceFees) =>
  type === 'all' ? ALL_CITIES : type === 'store' ? `${name}, ${code}` : (name ?? code ?? '');

export const isDefault = ({ scope_type: type }: PlaceFees) => type === 'all';

/** The default is no "own" setting of a place. */
export const hasOwn = (place: PlaceFees, kind: FeeKind) => !isDefault(place) && place[kind].own;

/** Undefined when the link names a place that isn't there, or that belongs to another city. */
export const findPlace = (places: PlaceFees[], code: string | null) =>
  code === null
    ? places.find(isDefault)
    : places.find((place) => place.code?.toLowerCase() === code.toLowerCase());

const cityOf = (places: PlaceFees[], { city_id: id }: PlaceFees) =>
  places.find((place) => place.scope_type === 'city' && place.scope_id === id);

/** Whose fees count in a place without own ones: "Bengaluru" or "all cities". */
export function feesOwner(places: PlaceFees[], place: PlaceFees, kind: FeeKind): string {
  const city = place[kind].from_scope_type === 'city' ? cityOf(places, place) : undefined;
  return city ? placeName(city) : 'all cities';
}

/** Below a name in the picker. */
export function feesHint(places: PlaceFees[], place: PlaceFees, kind: FeeKind): string {
  if (isDefault(place)) return 'Default';
  const from = hasOwn(place, kind)
    ? 'Own fees'
    : place[kind].from_scope_type === 'city'
      ? `Uses ${feesOwner(places, place, kind)}`
      : 'Uses the default';
  const city = place.scope_type === 'store' ? cityOf(places, place) : undefined;
  return city ? `Store in ${placeName(city)}. ${from}` : from;
}

const storesOf = (places: PlaceFees[], city: PlaceFees) =>
  places.filter((one) => one.scope_type === 'store' && one.city_id === city.scope_id);

/** Places inside this one with fees of their own: they stay as they are when it changes. */
export const ownPlacesIn = (places: PlaceFees[], place: PlaceFees, kind: FeeKind) =>
  (isDefault(place) ? places : place.scope_type === 'city' ? storesOf(places, place) : []).filter(
    (one) => hasOwn(one, kind)
  );

/** "Used by 4 of 5 stores"; null for a store or a city without stores. */
export function usedBy(places: PlaceFees[], place: PlaceFees, kind: FeeKind): string | null {
  if (place.scope_type !== 'city') return null;
  const stores = storesOf(places, place);
  if (stores.length === 0) return null;
  const following = stores.filter((store) => !hasOwn(store, kind)).length;
  return following === stores.length
    ? `Used by ${stores.length === 1 ? 'its store' : `all ${stores.length} stores`}`
    : `Used by ${following} of ${stores.length} stores`;
}
