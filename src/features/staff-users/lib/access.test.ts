import { describe, expect, it } from 'vitest';
import { roles } from '../test-utils';
import { accessSummary, levelBlockedReason, maxLevel, toScope, validateAccess } from './access';

describe('assign roles and scope (IAM-W3.3)', () => {
  it('scope cannot be wider than the widest picked role', () => {
    expect(maxLevel(roles, ['r-store'])).toBe('stores');
    expect(levelBlockedReason('city', 'stores')).toMatch(/at most Stores/);
    expect(levelBlockedReason('stores', 'city')).toBeNull();
  });

  it('validates like the backend', () => {
    const base = { roleIds: ['r-city'], level: 'city' as const, cityIds: [], storeIds: [] };
    expect(validateAccess({ ...base, roleIds: [] }, roles).roles).toBe('Pick at least one role.');
    expect(validateAccess(base, roles).cities).toBe('Pick at least one city.');
    expect(validateAccess({ ...base, level: 'stores', cityIds: ['blr', 'hyd'] }, roles)).toEqual({
      cities: 'Stores must belong to one city.',
      stores: 'Pick at least one store.'
    });
    expect(validateAccess({ ...base, level: 'platform' }, roles).roles).toMatch(/at most City/);
    expect(validateAccess({ ...base, cityIds: ['blr'] }, roles)).toEqual({});
  });

  it('builds the scope body and a plain summary', () => {
    const draft = {
      roleIds: ['r-store'],
      level: 'stores' as const,
      cityIds: ['blr'],
      storeIds: ['a', 'b']
    };
    expect(toScope(draft)).toEqual({ level: 'stores', city_ids: ['blr'], store_ids: ['a', 'b'] });
    expect(accessSummary(draft, roles)).toMatch(/^Can do what Store manager allows, in 2 stores\./);
  });
});
