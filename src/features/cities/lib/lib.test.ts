import { describe, expect, it } from 'vitest';
import { recordHref } from '@/features/audit-log/lib/paths';
import { city } from '../test-utils';
import { citiesSummary, cityHeadLabel } from './format';
import { cityAbilities } from './permissions';

describe('city labels', () => {
  it('names the city head, with +n for more', () => {
    expect(cityHeadLabel([])).toBeNull();
    expect(cityHeadLabel([{ id: '1', name: 'Ravi Kumar' }])).toBe('Ravi Kumar');
    expect(
      cityHeadLabel([
        { id: '1', name: 'Ravi Kumar' },
        { id: '2', name: 'Sana Qureshi' }
      ])
    ).toBe('Ravi Kumar +1');
  });

  it('splits the count by status only when all cities are on the screen', () => {
    const cities = [city({ status: 'live' }), city(), city()];
    expect(citiesSummary(cities, 3)).toBe('3 cities: 1 live, 2 coming soon');
    expect(citiesSummary(cities, 40)).toBe('40 cities');
    expect(citiesSummary([city()], 1)).toBe('1 city');
  });
});

describe('cityAbilities', () => {
  it('a city head can edit but not add a city, although the role has stores.*', () => {
    expect(cityAbilities({ permissions: ['stores.*'], scopeLevel: 'city' })).toEqual({
      canCreate: false,
      canEdit: true,
      canViewHistory: false
    });
    expect(cityAbilities({ permissions: ['*'], scopeLevel: 'platform' }).canCreate).toBe(true);
  });
});

it('audit entries of a city open its edit form', () => {
  expect(recordHref('city', 'c1')).toBe('/dashboard/stores/cities/c1/edit');
});
