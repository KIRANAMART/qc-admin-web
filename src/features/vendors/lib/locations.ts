import { opensText } from '@/features/stores/lib/opening-text';
import { formatDate, formatDay } from '@/features/vendor-applications/lib/dates';
import type { DayHours, VendorLocation, VendorLocationStatus } from '../types';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function dayText({ mode, opens_at, closes_at }: DayHours): string {
  if (mode === 'closed') return 'Closed';
  return mode === 'all_day' ? 'Open 24 hours' : `${opens_at} to ${closes_at}`;
}

/** Days next to each other with the same hours share a row: "Mon to Sat" 07:00 to 22:00. */
export function groupHours(hours: DayHours[]): { days: string; text: string }[] {
  const groups: { from: number; to: number; text: string }[] = [];
  for (const day of hours.toSorted((a, b) => a.weekday - b.weekday)) {
    const text = dayText(day);
    const last = groups.at(-1);
    if (last?.text === text && last.to === day.weekday - 1) last.to = day.weekday;
    else groups.push({ from: day.weekday, to: day.weekday, text });
  }
  return groups.map(({ from, to, text }) => ({ days: daysText(from, to), text }));
}

function daysText(from: number, to: number): string {
  if (from === 1 && to === 7) return 'Every day';
  const first = DAYS[from - 1]!;
  const last = DAYS[to - 1]!;
  return from === to ? first : `${first} ${to - from === 1 ? 'and' : 'to'} ${last}`;
}

/** The short line under the status. Null for a location without hours of its own (dark store stock). */
export function statusLine(location: VendorLocation, now = Date.now()): string | null {
  const { status, now: current } = location;
  if (!status) return null;
  if (status === 'setup') return `Needs ${missingText(location)}`;
  if (status === 'closed') return 'Switched off by the vendor';
  if (!current || current.within_hours) return 'Within its hours now';
  const opens = current.opens_at && `Opens ${opensText(current.opens_at, now)}`;
  return (
    [current.closure_name && `Closed for ${current.closure_name}`, opens]
      .filter(Boolean)
      .join('. ') || 'Outside its hours now'
  );
}

function missingText(location: VendorLocation): string {
  const missing = [
    location.hours === null && 'hours',
    location.radius_km === null && 'a radius',
    location.delivery_minutes === null && 'a delivery time'
  ].filter((part) => part !== false);
  if (missing.length === 0) return 'to be switched on';
  const last = missing.pop()!;
  return missing.length > 0 ? `${missing.join(', ')} and ${last}` : last;
}

/** "26 Jan 2027, Republic Day" or "24 Dec to 26 Dec 2026, Christmas" */
export function closureText(closure: VendorLocation['closures'][number] | undefined): string {
  if (!closure) return 'None planned';
  const { starts_on, ends_on, name } = closure;
  const dates =
    starts_on === ends_on
      ? formatDate(starts_on)
      : `${formatDay(starts_on)} to ${formatDate(ends_on)}`;
  return `${dates}, ${name}`;
}

export const addressText = (location: VendorLocation) =>
  `${location.building_street}, ${location.area} ${location.pincode}`;

export const radiusText = (location: VendorLocation) =>
  location.radius_km === null ? null : `${location.radius_km} km`;
export const deliveryTimeText = (location: VendorLocation) =>
  location.delivery_minutes === null ? null : `${location.delivery_minutes} min`;

/** "3 locations: 1 open, 1 closed, 1 in setup." Dark store stock has no statuses: "2 locations." */
export function locationsSummary(locations: VendorLocation[]): string {
  const total = `${locations.length} ${locations.length === 1 ? 'location' : 'locations'}`;
  const count = (status: VendorLocationStatus) =>
    locations.filter((location) => location.status === status).length;
  const parts = [
    [count('open'), 'open'],
    [count('closed'), 'closed'],
    [count('setup'), 'in setup']
  ].flatMap(([number, label]) => (number ? [`${number} ${label}`] : []));
  return parts.length > 0 ? `${total}: ${parts.join(', ')}.` : `${total}.`;
}
