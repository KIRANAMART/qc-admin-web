import { describe, expect, it } from 'vitest';
import { displayPhone, initials, lastLoginLabel, rolesLabel, scopeLabel } from './format';

const role = (name: string) => ({ id: name, code: name, name });

describe('staff user formatting', () => {
  it('lists up to 2 roles and counts the rest', () => {
    expect(rolesLabel([])).toBe('No role');
    expect(rolesLabel([role('City head')])).toBe('City head');
    expect(rolesLabel([role('A'), role('B'), role('C'), role('D')])).toBe('A, B +2');
  });

  it('describes the scope', () => {
    expect(scopeLabel({ level: 'platform', city_ids: [], store_ids: [] })).toBe('All cities');
    expect(scopeLabel({ level: 'city', city_ids: ['blr'], store_ids: [] })).toBe('1 city');
    expect(scopeLabel({ level: 'stores', city_ids: ['blr'], store_ids: ['a', 'b'] })).toBe(
      '2 stores'
    );
  });

  it('masks the mobile number unless told not to', () => {
    expect(displayPhone('+919876543210', true)).toBe('98XXXXX210');
    expect(displayPhone('+919876543210', false)).toBe('+91 9876543210');
    expect(displayPhone(null, true)).toBe('-');
  });

  it('shows Never, Just now or a relative time for the last login', () => {
    const now = Date.parse('2026-12-21T10:00:00Z');
    expect(lastLoginLabel(null, now)).toBe('Never');
    expect(lastLoginLabel('2026-12-21T09:59:50Z', now)).toBe('Just now');
    expect(lastLoginLabel('2026-12-21T07:00:00Z', now)).toBe('3 hours ago');
    expect(lastLoginLabel('2026-12-20T10:00:00Z', now)).toBe('yesterday');
  });

  it('makes initials from the first two names', () => {
    expect(initials('Priya  Sharma Rao')).toBe('PS');
  });
});
