import type { City, CityAbilities } from './types';

export const allAbilities: CityAbilities = {
  canCreate: true,
  canEdit: true,
  canViewHistory: true
};

export function city(overrides: Partial<City> = {}): City {
  return {
    id: 'pnq',
    name: 'Pune',
    state: 'Maharashtra',
    code: 'PNQ',
    status: 'coming_soon',
    expected_launch_on: null,
    latitude: 18.5204,
    longitude: 73.8567,
    stores: { open: 0, total: 2 },
    can_go_live: false,
    code_locked: true,
    city_heads: [],
    version: 3,
    created_at: '2026-12-01T10:00:00+00:00',
    updated_at: '2026-12-17T04:45:00+00:00',
    ...overrides
  };
}

export const cityPage = (cities: City[], total = cities.length) => ({
  data: cities,
  meta: { total, current_page: 1, last_page: 1 }
});
