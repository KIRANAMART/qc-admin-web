// Dates of a coupon are typed and shown in Indian time, and sent with its time zone.
const IST_MS = 5.5 * 3600 * 1000;

/** A day and a time as in the two boxes of the form. */
export interface Moment {
  /** 2027-01-02 */
  date: string;
  /** 18:00 */
  time: string;
}

export function toMoment(iso: string): Moment {
  const [date = '', time = ''] = new Date(Date.parse(iso) + IST_MS).toISOString().split('T');
  return { date, time: time.slice(0, 5) };
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}$/;

/** "2027-01-02T18:00:00+05:30"; null while a box is empty. */
export const toIso = ({ date, time }: Moment): string | null =>
  DATE.test(date) && TIME.test(time) ? `${date}T${time}:00+05:30` : null;

const format = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-IN', { ...options, timeZone: 'Asia/Kolkata' });
const shortDay = format({ day: 'numeric', month: 'short' });
const longDay = format({ day: 'numeric', month: 'long' });
const year = format({ year: 'numeric' });

const withYear = (day: string, at: Date, now: number) =>
  Number(year.format(at)) < Number(year.format(now)) ? `${day} ${year.format(at)}` : day;

/** "20 Dec", "31 Dec, 18:00", "12 Nov 2025"; a time only when it is not `usual`. */
export function shortMoment(iso: string, usual: string, now = Date.now()): string {
  const { time } = toMoment(iso);
  const day = withYear(shortDay.format(new Date(iso)), new Date(iso), now);
  return time === usual ? day : `${day}, ${time}`;
}

/** "31 December", "31 December, 18:00". */
export function longMoment(iso: string, usual: string, now = Date.now()): string {
  const { time } = toMoment(iso);
  const day = withYear(longDay.format(new Date(iso)), new Date(iso), now);
  return time === usual ? day : `${day}, ${time}`;
}

/** A coupon starts at midnight and ends with the day, unless someone picks a time. */
export const DAY_START = '00:00';
export const DAY_END = '23:59';

export const isAhead = (iso: string, now = Date.now()) => Date.parse(iso) > now;
