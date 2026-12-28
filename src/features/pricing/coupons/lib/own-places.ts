import { storeName } from '../../shared/lib/pack-size';
import type { CouponAbilities, PriceStore } from '../../types';

/** Every city that has a store this person looks after, A to Z. */
export const citiesOf = (stores: PriceStore[]) =>
  [...new Map(stores.map(({ city }) => [city.id, city.name]))]
    .map(([id, name]) => ({ id, name }))
    .toSorted((a, b) => a.name.localeCompare(b.name));

/** The places of a city head or store manager: names of cities, else of stores. */
export const ownPlaces = (
  stores: PriceStore[],
  { wholeCities }: Pick<CouponAbilities, 'wholeCities'>
) => (wholeCities ? citiesOf(stores).map(({ name }) => name) : stores.map(storeName));
