import { describe, expect, it } from 'vitest';
import type { SessionUser } from '@/lib/auth/types';
import { initials, roleLine } from './user-menu';

const user: SessionUser = {
  id: '1',
  name: 'Anish Rai',
  email: 'anish@kiranamart.in',
  role: 'super_admin',
  permissions: [],
  scopeLabel: 'All cities'
};

describe('user menu labels (IAM-W1.3)', () => {
  it('builds initials from first and last name', () => {
    expect(initials('Anish Rai')).toBe('AR');
    expect(initials('  anish  kumar rai ')).toBe('AR');
    expect(initials('Anish')).toBe('AN');
  });

  it('shows role and scope', () => {
    expect(roleLine(user)).toBe('Super admin · All cities');
    expect(roleLine({ ...user, roleLabel: 'City head', scopeLabel: '2 cities' })).toBe(
      'City head · 2 cities'
    );
  });
});
