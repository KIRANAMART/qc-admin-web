const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0
});

/** 200000 -> "₹2,000". Only for fees and limits, which are whole rupees. */
export const wholeRupees = (paise: number) => rupees.format(paise / 100);

/** "A", "A and B", "A, B and C". */
export function listOf(names: string[]): string {
  if (names.length < 2) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}

/** Names of a long list, "Pune, Delhi and 4 more". */
export const shortListOf = (names: string[], most = 3) =>
  names.length > most
    ? `${names.slice(0, most).join(', ')} and ${names.length - most} more`
    : listOf(names);

/** One value of a setting, before and after a change. */
export interface ChangeLine {
  label: string;
  before: string;
  after: string;
}

export const changedLines = (lines: ChangeLine[]) =>
  lines.filter(({ before, after }) => before !== after);

const moment = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'Asia/Kolkata'
});

/** "22 Dec 2026, 11:40" in IST: a setting can be years old. */
export const formatMoment = (iso: string) => moment.format(new Date(iso));
