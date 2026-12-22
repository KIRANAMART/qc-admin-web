import type { Store, StoreTimings } from '../types';
import { missingSetup } from './format';

const IST = 'Asia/Kolkata';
const time = new Intl.DateTimeFormat('en-IN', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: IST
});
const day = new Intl.DateTimeFormat('en-CA', { dateStyle: 'short', timeZone: IST });
const dayName = new Intl.DateTimeFormat('en-IN', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: IST
});
const DAY_MS = 24 * 3600 * 1000;

const isSameDay = (a: number, b: number) => day.format(a) === day.format(b);

/** "today", "tomorrow" or "Tue, 26 Jan" in Indian time. */
function dayWord(at: number, now: number): string {
  if (isSameDay(at, now)) return 'today';
  if (isSameDay(at, now + DAY_MS)) return 'tomorrow';
  return dayName.format(at);
}

/** "until 00:00 today": midnight belongs to the day that ends. */
export function closesText(iso: string | null, now: number): string {
  if (!iso) return 'all day, every day';
  const at = Date.parse(iso);
  return `until ${time.format(at)} ${dayWord(at - 1, now)}`;
}

export const opensText = (iso: string, now: number) =>
  `at ${time.format(Date.parse(iso))} ${dayWord(Date.parse(iso), now)}`;

type Now = StoreTimings['now'];

/**
 * The two lines next to the switch. Customers can order only when the switch is on, the time is
 * inside the timings and the city is live, so each of those that is missing is named.
 */
export function switchText(
  store: Pick<Store, 'status' | 'setup' | 'city'>,
  timings: Now | undefined,
  now: number = Date.now()
): { title: string; text: string } {
  if (store.status === 'setup') {
    const missing = missingSetup(store.setup);
    return {
      title: 'Not open yet',
      text: missing
        ? `Add ${missing}, then switch it on.`
        : 'Everything is ready. Switch it on to open.'
    };
  }
  if (store.status === 'closed') {
    const missing = missingSetup(store.setup);
    return {
      title: 'Not taking orders',
      text: missing ? `Add ${missing} first, then switch it on.` : 'Switch it on to open.'
    };
  }
  if (store.city.status !== 'live') {
    return {
      title: 'Switched on',
      text: `${store.city.name} is still Coming soon, so customers can't order yet.`
    };
  }
  if (!timings) return { title: 'Taking orders', text: 'Switched on, within its timings.' };
  if (timings.within_hours) {
    return { title: 'Taking orders', text: `Open now, ${closesText(timings.closes_at, now)}.` };
  }
  const closure = timings.closure_name ? `Closed for ${timings.closure_name}. ` : '';
  const next = timings.opens_at ? `Opens ${opensText(timings.opens_at, now)}.` : '';
  return {
    title: 'Switched on, outside its timings',
    text: `${closure}${next}`.trim() || 'No opening hours are planned.'
  };
}

/** Last line of the "Open store?" question. */
export function openDialogText(timings: Now | undefined, now: number = Date.now()): string {
  const base = 'Customers in its service area can order straight away.';
  if (!timings) return 'Customers in its service area can order during its timings.';
  if (timings.within_hours) {
    return timings.closes_at
      ? `${base} It takes orders ${closesText(timings.closes_at, now)}.`
      : base;
  }
  return timings.opens_at
    ? `It is outside its timings now. Customers can order from ${opensText(timings.opens_at, now).replace(/^at /, '')}.`
    : 'It is outside its timings now.';
}

/** "Every day 06:00 to 00:00", "6 days a week, 06:00 to 22:00", "5 days a week, hours vary". */
export function hoursSummary(hours: StoreTimings['hours']): string {
  const open = (hours?.days ?? []).filter((d) => d.mode !== 'closed');
  if (open.length === 0) return 'No timings yet';
  const texts = new Set(
    open.map((d) => (d.mode === 'all_day' ? '24 hours' : `${d.opens_at} to ${d.closes_at}`))
  );
  const same = texts.size === 1 ? [...texts][0] : 'hours vary';
  return open.length === 7 && texts.size === 1
    ? `Every day ${same}`
    : `${open.length} ${open.length === 1 ? 'day' : 'days'} a week, ${same}`;
}
