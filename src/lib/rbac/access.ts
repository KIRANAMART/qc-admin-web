// Route and navigation rules (KAN-57): pure functions over the module registry, so the
// sidebar, Cmd+K, breadcrumbs and route guards all decide the same way.

import { adminModules, allEntries, type ModuleEntry, type Release } from '@/config/modules';
import type { NavGroup, NavItem } from '@/types';
import { can } from './can';

export type AccessResult = 'ok' | 'forbidden' | 'not-found';

type Match = { entry: ModuleEntry; moduleTitle: string; exact: boolean; dynamicSegments: number };

function patternToRegex(path: string, exact: boolean): RegExp {
  const body = path.replace(/[.*+?^${}()|\\]/g, '\\$&').replace(/\\?\[[^\]]+\\?\]/g, '[^/]+');
  return new RegExp(`^${body}${exact ? '' : '(?:/.*)?'}$`);
}

/**
 * The registry entry for a URL path. `exact` matches the pattern only (used for
 * placeholder routing); otherwise deeper paths fall under their closest entry
 * (used for breadcrumbs). Static segments win over `[id]` (orders/vendor beats orders/[id]).
 */
export function findEntry(pathname: string, mode: 'exact' | 'prefix' = 'exact') {
  const path = pathname.replace(/\/+$/, '') || '/';
  const matches: Match[] = [];
  for (const { module, entry } of allEntries) {
    if (!entry.path || entry.kind === 'public') continue;
    const exact = patternToRegex(entry.path, true).test(path);
    if (exact || (mode === 'prefix' && patternToRegex(entry.path, false).test(path))) {
      matches.push({
        entry,
        moduleTitle: module.title,
        exact,
        dynamicSegments: (entry.path.match(/\[/g) ?? []).length
      });
    }
  }
  matches.sort(
    (a, b) =>
      Number(b.exact) - Number(a.exact) ||
      a.dynamicSegments - b.dynamicSegments ||
      (b.entry.path?.length ?? 0) - (a.entry.path?.length ?? 0)
  );
  return matches[0];
}

export function entryByCode(code: string): ModuleEntry | undefined {
  return allEntries.find(({ entry }) => entry.code === code)?.entry;
}

/** Hidden releases look like missing pages (404); missing permission is 403. */
export function checkAccess(
  permissions: readonly string[],
  entry: ModuleEntry,
  releases: readonly Release[]
): AccessResult {
  if (!releases.includes(entry.release)) return 'not-found';
  return can(permissions, entry.permission) ? 'ok' : 'forbidden';
}

/** Sidebar sections. Order follows the daily work of an ops team, not module numbers. */
const NAV_SECTIONS: { label: string; modules: string[] }[] = [
  { label: 'Operations', modules: ['dashboard', 'orders', 'inventory', 'stores', 'delivery'] },
  { label: 'Commerce', modules: ['catalog', 'pricing', 'customers', 'partners', 'finance'] },
  { label: 'Engagement', modules: ['support', 'content'] },
  { label: 'Administration', modules: ['reports', 'access', 'settings'] }
];

/** Sidebar and Cmd+K items the user may open: only `page` entries of enabled releases. */
export function buildNav(permissions: readonly string[], releases: readonly Release[]): NavGroup[] {
  return NAV_SECTIONS.map(({ label, modules }) => ({
    label,
    items: modules
      .map((key) => adminModules.find((module) => module.key === key))
      .flatMap((module): NavItem[] => {
        if (!module) return [];
        const pages = module.entries.filter(
          (entry) =>
            entry.kind === 'page' &&
            entry.path &&
            checkAccess(permissions, entry, releases) === 'ok'
        );
        if (pages.length === 0) return [];
        return [
          {
            title: module.title,
            url: pages[0].path!,
            icon: module.icon,
            items: pages.map((entry) => ({ title: entry.title, url: entry.path! }))
          }
        ];
      })
  })).filter((group) => group.items.length > 0);
}

/** Breadcrumbs from the registry: module, then entry, then any deeper static segment. */
export function breadcrumbsFor(pathname: string): { title: string; link: string }[] {
  const match = findEntry(pathname, 'prefix');
  if (!match?.entry.path) return [{ title: 'Dashboard', link: '/dashboard/overview' }];
  const base = match.entry.path.split('/').length;
  const segments = pathname.replace(/\/+$/, '').split('/');
  const crumbs = [
    { title: match.moduleTitle, link: pathname },
    { title: match.entry.title, link: segments.slice(0, base).join('/') }
  ];
  for (let i = base; i < segments.length; i++) {
    const segment = segments[i];
    crumbs.push({
      title: segment.charAt(0).toUpperCase() + segment.slice(1).replace(/-/g, ' '),
      link: segments.slice(0, i + 1).join('/')
    });
  }
  // The module crumb links to its first page when it is not the current entry
  crumbs[0].link = crumbs[1].link;
  return crumbs;
}
