import type { StaffScope, StaffStatus, StaffUser } from '../types';

export const STATUS_LABELS: Record<StaffStatus, string> = {
  active: 'Active',
  invited: 'Invited',
  inactive: 'Inactive'
};

/** IAM-W2.1: "Super admin, City head +2" when a user has more than 2 roles. */
export function rolesLabel(roles: StaffUser['roles']): string {
  if (roles.length === 0) return 'No role';
  const names = roles.map((role) => role.name);
  return names.length > 2
    ? `${names.slice(0, 2).join(', ')} +${names.length - 2}`
    : names.join(', ');
}

/** City and store names arrive with the Stores module (STR); until then counts. */
export function scopeLabel(scope: StaffScope): string {
  if (scope.level === 'platform') return 'All cities';
  if (scope.level === 'city') {
    const n = scope.city_ids.length;
    return `${n} ${n === 1 ? 'city' : 'cities'}`;
  }
  const n = scope.store_ids.length;
  return `${n} ${n === 1 ? 'store' : 'stores'}`;
}

/** +919876543210 -> 98XXXXX210 (IAM-W2.1, for everyone but super admins). */
export function displayPhone(phone: string | null, masked: boolean): string {
  if (!phone) return '-';
  const digits = phone.replace(/^\+91/, '');
  if (!masked) return `+91 ${digits}`;
  return `${digits.slice(0, 2)}XXXXX${digits.slice(-3)}`;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

const dateTime = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Kolkata'
});

export function formatDateTime(iso: string | null): string {
  return iso ? dateTime.format(new Date(iso)) : '-';
}

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
const STEPS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60]
];

/** "3 hours ago"; "Never" for staff who have not signed in yet. */
export function lastLoginLabel(iso: string | null, now: number = Date.now()): string {
  if (!iso) return 'Never';
  const seconds = Math.round((new Date(iso).getTime() - now) / 1000);
  for (const [unit, size] of STEPS) {
    if (Math.abs(seconds) >= size) return relative.format(Math.round(seconds / size), unit);
  }
  return 'Just now';
}
