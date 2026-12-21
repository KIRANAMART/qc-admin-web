// Permission matrix rules (IAM-W3.2), pure so they are easy to test:
// - a code is <module>.<entry>.<action>; a module row = all its entries (sub-modules)
// - ticking any action also ticks View; unticking View clears the whole entry
// - "–" (n/a) when the module has no such action

import { can } from '@/lib/rbac/can';
import type { PermissionModule } from '../types';

export const ACTIONS = ['view', 'create', 'edit', 'delete', 'approve'] as const;
export type MatrixAction = (typeof ACTIONS)[number];

export const ACTION_LABELS: Record<MatrixAction, string> = {
  view: 'View',
  create: 'Create',
  edit: 'Edit',
  delete: 'Delete',
  approve: 'Approve'
};

export type CellState = 'on' | 'off' | 'partial' | 'na';

export const permissionCode = (moduleKey: string, entryKey: string, action: string) =>
  `${moduleKey}.${entryKey}.${action}`;

const entryCodes = (mod: PermissionModule, entryKey: string, actions: readonly string[]) =>
  actions
    .filter((action) => mod.actions.includes(action))
    .map((action) => permissionCode(mod.key, entryKey, action));

export function entryCell(
  granted: ReadonlySet<string>,
  mod: PermissionModule,
  entryKey: string,
  action: MatrixAction
): CellState {
  if (!mod.actions.includes(action)) return 'na';
  return granted.has(permissionCode(mod.key, entryKey, action)) ? 'on' : 'off';
}

export function moduleCell(
  granted: ReadonlySet<string>,
  mod: PermissionModule,
  action: MatrixAction
): CellState {
  if (!mod.actions.includes(action)) return 'na';
  const on = mod.entries.filter((e) => granted.has(permissionCode(mod.key, e.key, action)));
  if (on.length === 0) return 'off';
  return on.length === mod.entries.length ? 'on' : 'partial';
}

/** The "All" column of a module row. */
export function moduleAllCell(granted: ReadonlySet<string>, mod: PermissionModule): CellState {
  const states = ACTIONS.map((action) => moduleCell(granted, mod, action)).filter(
    (state) => state !== 'na'
  );
  if (states.every((state) => state === 'on')) return 'on';
  if (states.every((state) => state === 'off')) return 'off';
  return 'partial';
}

function setEntry(
  next: Set<string>,
  mod: PermissionModule,
  entryKey: string,
  action: MatrixAction,
  on: boolean
) {
  if (!mod.actions.includes(action)) return;
  if (on) {
    next.add(permissionCode(mod.key, entryKey, action));
    if (action !== 'view') next.add(permissionCode(mod.key, entryKey, 'view'));
    return;
  }
  const remove = action === 'view' ? entryCodes(mod, entryKey, ACTIONS) : [];
  remove.push(permissionCode(mod.key, entryKey, action));
  for (const code of remove) next.delete(code);
}

export function toggleEntry(
  granted: ReadonlySet<string>,
  mod: PermissionModule,
  entryKey: string,
  action: MatrixAction,
  on: boolean
): Set<string> {
  const next = new Set(granted);
  setEntry(next, mod, entryKey, action, on);
  return next;
}

/** A module cell sets the action on every sub-module of that module. */
export function toggleModule(
  granted: ReadonlySet<string>,
  mod: PermissionModule,
  action: MatrixAction,
  on: boolean
): Set<string> {
  const next = new Set(granted);
  for (const entry of mod.entries) setEntry(next, mod, entry.key, action, on);
  return next;
}

/** "All" on a module row: every action of every sub-module, or nothing. */
export function toggleModuleAll(
  granted: ReadonlySet<string>,
  mod: PermissionModule,
  on: boolean
): Set<string> {
  const next = new Set(granted);
  for (const entry of mod.entries) {
    for (const code of entryCodes(mod, entry.key, ACTIONS)) {
      if (on) next.add(code);
      else next.delete(code);
    }
  }
  return next;
}

/** Column header: the action on every module that has it. */
export function toggleColumn(
  granted: ReadonlySet<string>,
  catalog: readonly PermissionModule[],
  action: MatrixAction,
  on: boolean
): Set<string> {
  let next = new Set(granted);
  for (const mod of catalog) next = toggleModule(next, mod, action, on);
  return next;
}

export function columnCell(
  granted: ReadonlySet<string>,
  catalog: readonly PermissionModule[],
  action: MatrixAction
): CellState {
  const states = catalog.map((mod) => moduleCell(granted, mod, action));
  const applicable = states.filter((state) => state !== 'na');
  if (applicable.length === 0) return 'na';
  if (applicable.every((state) => state === 'on')) return 'on';
  if (applicable.every((state) => state === 'off')) return 'off';
  return 'partial';
}

/** "12 of 49 module permissions on": module x action pairs that are fully ticked. */
export function countModulePermissions(
  granted: ReadonlySet<string>,
  catalog: readonly PermissionModule[]
): { on: number; total: number } {
  let on = 0;
  let total = 0;
  for (const mod of catalog) {
    for (const action of ACTIONS) {
      const state = moduleCell(granted, mod, action);
      if (state === 'na') continue;
      total += 1;
      if (state === 'on') on += 1;
    }
  }
  return { on, total };
}

/** Codes the catalog knows, each non-view code with its view (what the backend stores). */
export function normalizePermissions(
  codes: Iterable<string>,
  catalog: readonly PermissionModule[]
): string[] {
  const known = new Set(catalog.flatMap((mod) => mod.entries.flatMap((e) => e.permissions)));
  const out = new Set<string>();
  for (const code of codes) {
    if (!known.has(code)) continue;
    out.add(code);
    const [moduleKey, entryKey] = code.split('.');
    const view = permissionCode(moduleKey ?? '', entryKey ?? '', 'view');
    if (known.has(view)) out.add(view);
  }
  return [...out].toSorted();
}

/**
 * The backend only lets you grant what you hold yourself (IAM-B3 GrantGuard); those cells are
 * shown disabled. A super admin ('*') holds everything.
 */
export const canGrant = (viewerPermissions: readonly string[], code: string) =>
  can(viewerPermissions, code);
