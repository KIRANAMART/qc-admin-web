import { describe, expect, it } from 'vitest';
import { enabledReleases } from '@/config/features';
import { MOCK_ROLE_PERMISSIONS } from './roles.mock';
import { breadcrumbsFor, buildNav, checkAccess, entryByCode, findEntry } from './access';
import { can } from './can';

const R1 = enabledReleases({});
const ALL = enabledReleases({ FEATURE_R2: 'true' });
const links = (permissions: readonly string[], releases = R1) =>
  buildNav(permissions, releases).flatMap((g) => g.items.flatMap((i) => i.items ?? []));

describe('can', () => {
  it('matches exact codes, module wildcards and *', () => {
    expect(can(['orders.cancel'], 'orders.cancel')).toBe(true);
    expect(can(['orders.*'], 'orders.refund')).toBe(true);
    expect(can(['*'], 'finance.refunds')).toBe(true);
    expect(can(['orders.list'], 'orders.cancel')).toBe(false);
    expect(can(['orders.*'], 'ordersx.list')).toBe(false);
    expect(can([], 'orders.list')).toBe(false);
  });
});

describe('findEntry', () => {
  it('prefers a static route over [id]', () => {
    expect(findEntry('/dashboard/orders/vendor')?.entry.code).toBe('M02.7');
    expect(findEntry('/dashboard/orders/ORD-123')?.entry.code).toBe('M02.2');
    expect(findEntry('/dashboard/orders/ORD-123/refund')?.entry.code).toBe('M02.5');
  });

  it('is exact by default and finds the closest entry in prefix mode', () => {
    expect(findEntry('/dashboard/orders/1/nope')).toBeUndefined();
    expect(findEntry('/dashboard/nope')).toBeUndefined();
    expect(findEntry('/dashboard/account/profile', 'prefix')?.entry.code).toBe('M16.2');
  });
});

describe('checkAccess', () => {
  const refunds = entryByCode('M08.3')!;
  const riders = entryByCode('M10.1')!;
  it('403 without the permission, 404 for a release that is switched off', () => {
    expect(checkAccess(MOCK_ROLE_PERMISSIONS.store_manager, refunds, R1)).toBe('forbidden');
    expect(checkAccess(MOCK_ROLE_PERMISSIONS.finance, refunds, R1)).toBe('ok');
    expect(checkAccess(['*'], riders, R1)).toBe('not-found');
    expect(checkAccess(['*'], riders, ALL)).toBe('ok');
  });
});

// KAN-57 AC 2: a role with fewer permissions sees fewer items.
describe('buildNav', () => {
  it('shows a store manager fewer links than a super admin, and none it cannot open', () => {
    const admin = links(MOCK_ROLE_PERMISSIONS.super_admin);
    const store = links(MOCK_ROLE_PERMISSIONS.store_manager);
    expect(store.length).toBeGreaterThan(0);
    expect(store.length).toBeLessThan(admin.length);
    for (const link of store) {
      const match = findEntry(link.url)!;
      expect(checkAccess(MOCK_ROLE_PERMISSIONS.store_manager, match.entry, R1)).toBe('ok');
    }
    expect(store.map((l) => l.url)).not.toContain('/dashboard/finance/transactions');
  });

  it('hides R2 pages until FEATURE_R2 is on, and never lists detail pages', () => {
    const r1 = links(['*']).map((l) => l.url);
    const all = links(['*'], ALL).map((l) => l.url);
    expect(r1).not.toContain('/dashboard/delivery/riders');
    expect(all).toContain('/dashboard/delivery/riders');
    expect(all.some((url) => url.includes('['))).toBe(false);
  });

  it('gives every role its own sidebar', () => {
    const counts = Object.values(MOCK_ROLE_PERMISSIONS).map((p) => links(p).length);
    expect(Math.min(...counts)).toBeGreaterThan(0);
  });
});

describe('breadcrumbsFor', () => {
  it('builds module > entry > deeper segment from the registry', () => {
    expect(breadcrumbsFor('/dashboard/finance/refunds').map((c) => c.title)).toEqual([
      'Finance',
      'Refunds Queue'
    ]);
    expect(breadcrumbsFor('/dashboard/account/notification-settings').map((c) => c.title)).toEqual([
      'My Account',
      'My Profile',
      'Notification settings'
    ]);
  });
});
