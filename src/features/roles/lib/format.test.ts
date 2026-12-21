import { describe, expect, it } from 'vitest';
import { role } from '../test-utils';
import { filterRoles, isWider, rolesSummary, sortRoles, widestLevel } from './format';

const roles = [
  role({ id: 'c2', name: 'Zeta custom' }),
  role({ id: 's1', name: 'Store manager', is_system: true, description: 'Dark stores' }),
  role({ id: 'c1', name: 'Alpha custom', description: null })
];

describe('roles list helpers (IAM-W3.1)', () => {
  it('sorts system roles first, then custom A-Z', () => {
    expect(sortRoles(roles).map((r) => r.id)).toEqual(['s1', 'c1', 'c2']);
  });

  it('searches name and description, filters by type', () => {
    expect(filterRoles(roles, 'dark', 'all').map((r) => r.id)).toEqual(['s1']);
    expect(filterRoles(roles, '', 'custom').map((r) => r.id)).toEqual(['c2', 'c1']);
    expect(filterRoles(roles, 'ALPHA', 'system')).toEqual([]);
  });

  it('summary and scope width', () => {
    expect(rolesSummary(roles)).toBe('3 roles (1 system, 2 custom)');
    expect(isWider('platform', 'city')).toBe(true);
    expect(widestLevel(['stores', 'city'])).toBe('city');
    expect(widestLevel([])).toBeNull();
  });
});
