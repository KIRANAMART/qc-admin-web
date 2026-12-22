import type { City, CityStatus } from '../types';

export const CITY_STATUSES = ['live', 'coming_soon'] as const satisfies readonly CityStatus[];

export const STATUS_LABELS: Record<CityStatus, string> = {
  live: 'Live',
  coming_soon: 'Coming soon'
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const citiesCount = (n: number) => plural(n, 'city', 'cities');
export const storesCount = (n: number) => plural(n, 'store', 'stores');

/** "Ravi Kumar", "Ravi Kumar +1", or null when nobody is assigned. */
export function cityHeadLabel(heads: City['city_heads']): string | null {
  const [first, ...rest] = heads;
  if (!first) return null;
  return rest.length > 0 ? `${first.name} +${rest.length}` : first.name;
}

/**
 * List footer: "5 cities: 3 live, 2 coming soon". The API has no totals per status, so the split
 * shows only when every matching city is on the screen.
 */
export function citiesSummary(cities: City[], total: number): string {
  if (cities.length !== total) return citiesCount(total);
  const parts = CITY_STATUSES.map((status) => ({
    status,
    n: cities.filter((city) => city.status === status).length
  })).filter(({ n }) => n > 0);
  if (parts.length < 2) return citiesCount(total);
  const split = parts.map(({ status, n }) => `${n} ${STATUS_LABELS[status].toLowerCase()}`);
  return `${citiesCount(total)}: ${split.join(', ')}`;
}
