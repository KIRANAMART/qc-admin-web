const IST = 'Asia/Kolkata';
const DAY_MS = 24 * 3600 * 1000;

/** From this many days on, a waiting application is shown in red. */
export const LATE_AFTER_DAYS = 3;
/** A licence must be valid this much longer (backend rule for sending an application). */
export const LICENCE_MIN_DAYS = 30;

const shortDate = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  timeZone: IST
});
const longDate = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: IST
});
// en-CA writes 2026-12-22, so a calendar day in India can be compared as text or a number.
const isoDay = new Intl.DateTimeFormat('en-CA', { timeZone: IST });

/** "20 Dec" */
export const formatDay = (iso: string) => shortDate.format(new Date(iso));
/** "20 Dec 2026"; also for dates without a time, such as 2028-06-30. */
export const formatDate = (iso: string) => longDate.format(new Date(iso));

const dayNumber = (day: string) => Date.parse(`${day}T00:00:00Z`) / DAY_MS;
const today = (now: number) => dayNumber(isoDay.format(now));

/** Calendar days in India since the application was sent: 0 = today. */
export const daysWaiting = (iso: string, now = Date.now()) =>
  Math.max(0, today(now) - dayNumber(isoDay.format(new Date(iso))));

export function waitingText(days: number): string {
  if (days === 0) return 'Today';
  return days === 1 ? '1 day' : `${days} days`;
}

/** Days until a date such as 2028-06-30; negative = already over. */
export const daysUntil = (date: string, now = Date.now()) => dayNumber(date) - today(now);
