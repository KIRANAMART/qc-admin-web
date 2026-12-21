import type { Role, ScopeLevel } from '../types';

export const SCOPE_LEVELS = ['platform', 'city', 'stores'] as const satisfies readonly ScopeLevel[];

export const SCOPE_LEVEL_LABELS: Record<ScopeLevel, string> = {
  platform: 'Platform',
  city: 'City',
  stores: 'Stores'
};

/** Platform > City > Stores. A user's scope can't be wider than their widest role (IAM-B3). */
const WIDTH: Record<ScopeLevel, number> = { platform: 3, city: 2, stores: 1 };

export const isWider = (a: ScopeLevel, b: ScopeLevel) => WIDTH[a] > WIDTH[b];

export function widestLevel(levels: readonly ScopeLevel[]): ScopeLevel | null {
  return levels.reduce<ScopeLevel | null>(
    (widest, level) => (widest === null || isWider(level, widest) ? level : widest),
    null
  );
}

/** System roles first, then custom, each A-Z (IAM-W3.1). */
export function sortRoles(roles: readonly Role[]): Role[] {
  return roles.toSorted(
    (a, b) => Number(b.is_system) - Number(a.is_system) || a.name.localeCompare(b.name)
  );
}

export type RoleTypeFilter = 'all' | 'system' | 'custom';

/** Search name + description (case-insensitive) and the System / Custom filter. */
export function filterRoles(roles: readonly Role[], search: string, type: RoleTypeFilter): Role[] {
  const q = search.trim().toLowerCase();
  return roles.filter(
    (role) =>
      (type === 'all' || role.is_system === (type === 'system')) &&
      (q === '' ||
        role.name.toLowerCase().includes(q) ||
        (role.description ?? '').toLowerCase().includes(q))
  );
}

export function rolesSummary(roles: readonly Role[]): string {
  const system = roles.filter((role) => role.is_system).length;
  const custom = roles.length - system;
  return `${roles.length} ${roles.length === 1 ? 'role' : 'roles'} (${system} system, ${custom} custom)`;
}

/** "19 Dec 2026" in IST. */
export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata'
  }).format(date);
}
