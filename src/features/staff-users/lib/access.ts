import { isWider, SCOPE_LEVEL_LABELS, widestLevel } from '@/features/roles/lib/format';
import type { StaffRole, StaffScope } from '../types';

type Level = StaffScope['level'];

export interface AccessDraft {
  roleIds: string[];
  level: Level;
  /** Comma or space separated codes until the Stores module brings city / store pickers. */
  cities: string;
  stores: string;
}

export type AccessErrors = Partial<Record<'roles' | 'cities' | 'stores', string>>;

export const SCOPE_CHOICES: { level: Level; label: string; hint: string }[] = [
  { level: 'platform', label: 'All cities', hint: 'Everything in every city.' },
  { level: 'city', label: 'Cities', hint: 'Only the cities picked below.' },
  { level: 'stores', label: 'Specific stores', hint: 'Only the stores picked below, in one city.' }
];

export const parseIds = (text: string) => [
  ...new Set(
    text
      .split(/[\s,]+/)
      .map((id) => id.trim())
      .filter(Boolean)
  )
];

export function draftFrom(roleIds: string[], scope: StaffScope): AccessDraft {
  return {
    roleIds,
    level: scope.level,
    cities: scope.city_ids.join(', '),
    stores: scope.store_ids.join(', ')
  };
}

/** Widest scope the picked roles allow (a user's scope can't be wider, IAM-B3). */
export function maxLevel(roles: readonly StaffRole[], roleIds: readonly string[]): Level | null {
  return widestLevel(roles.filter((role) => roleIds.includes(role.id)).map((r) => r.scope_level));
}

/** Why a scope choice is disabled, or null when it can be picked. */
export function levelBlockedReason(level: Level, max: Level | null): string | null {
  if (max === null || !isWider(level, max)) return null;
  return `The picked roles allow at most ${SCOPE_LEVEL_LABELS[max]} scope.`;
}

/** Same rules as the backend (AccessRules + StoresNeedOneCity), so most errors show before Save. */
export function validateAccess(draft: AccessDraft, roles: readonly StaffRole[]): AccessErrors {
  const errors: AccessErrors = {};
  if (draft.roleIds.length === 0) errors.roles = 'Pick at least one role.';
  const blocked = levelBlockedReason(draft.level, maxLevel(roles, draft.roleIds));
  if (blocked) errors.roles = blocked;
  const cities = parseIds(draft.cities);
  if (draft.level !== 'platform' && cities.length === 0) errors.cities = 'Pick at least one city.';
  if (draft.level === 'stores') {
    if (cities.length > 1) errors.cities = 'Stores must belong to one city.';
    if (parseIds(draft.stores).length === 0) errors.stores = 'Pick at least one store.';
  }
  return errors;
}

export function toScope(draft: AccessDraft): StaffScope {
  return {
    level: draft.level,
    city_ids: draft.level === 'platform' ? [] : parseIds(draft.cities),
    store_ids: draft.level === 'stores' ? parseIds(draft.stores) : []
  };
}

/** Plain-language summary of the result (IAM-W3.3). */
export function accessSummary(draft: AccessDraft, roles: readonly StaffRole[]): string {
  const names = roles.filter((role) => draft.roleIds.includes(role.id)).map((role) => role.name);
  if (names.length === 0) return 'No role picked: this person will not be able to open any page.';
  const where =
    draft.level === 'platform'
      ? 'in every city'
      : draft.level === 'city'
        ? `in ${parseIds(draft.cities).length || 'the picked'} ${parseIds(draft.cities).length === 1 ? 'city' : 'cities'}`
        : `in ${parseIds(draft.stores).length || 'the picked'} ${parseIds(draft.stores).length === 1 ? 'store' : 'stores'}`;
  return `Can do what ${names.join(' + ')} ${names.length === 1 ? 'allows' : 'allow'}, ${where}. Changes apply within 1 minute, without signing them out, and are written to the audit log.`;
}
