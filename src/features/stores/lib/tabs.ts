import type { Release } from '@/config/modules';
import { checkAccess, entryByCode } from '@/lib/rbac/access';
import type { StoreTab } from '../types';

export const OVERVIEW_TAB = 'M06.2';
export const AREA_TAB = 'M06.3';
export const TIMINGS_TAB = 'M06.4';

const LABELS: [code: string, label: string][] = [
  [AREA_TAB, 'Service area'],
  [TIMINGS_TAB, 'Timings'],
  ['M06.5', 'Capacity'],
  ['M06.6', 'Staff']
];

/** Tabs of the store page (STR-W2.3). One the admin may not open is left out. */
export function storeTabs(
  permissions: readonly string[],
  releases: readonly Release[]
): StoreTab[] {
  const others = LABELS.flatMap(([code, label]) => {
    const entry = entryByCode(code);
    if (!entry?.path || checkAccess(permissions, entry, releases) !== 'ok') return [];
    return [{ code, label, path: entry.path }];
  });
  return [{ code: OVERVIEW_TAB, label: 'Overview', path: '/dashboard/stores/[id]' }, ...others];
}
