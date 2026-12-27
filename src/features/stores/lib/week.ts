import { todayInIst } from '@/features/audit-log/lib/url-state';
import { addDays } from '../schemas/closure';
import {
  closingMinutes,
  DAY_MINUTES,
  dayProblem,
  toMinutes,
  type DayInput
} from '../schemas/opening-hours';
import type { StoreClosure } from '../types';

type ClosedDays = Pick<StoreClosure, 'starts_on' | 'ends_on'>;

/** 0 = Monday to 6 = Sunday, the index in the form. */
export const weekdayIndex = (day: string) => (new Date(day).getUTCDay() + 6) % 7;

/** Minutes since midnight, Indian time. */
const minutesInIst = (now: number) => Math.floor(now / 60_000 + 330) % DAY_MINUTES;

const isClosedOn = (day: string, closures: ClosedDays[]) =>
  closures.some((closure) => closure.starts_on <= day && closure.ends_on >= day);

/** Opening and closing minute of a day; null when it is closed or not filled in yet. */
function period(day: DayInput): [from: number, to: number] | null {
  if (!day.open || dayProblem(day)) return null;
  return day.allDay ? [0, DAY_MINUTES] : [toMinutes(day.opensAt), closingMinutes(day.closesAt)];
}

/** Whether a store with these hours and closures would take orders at this moment. */
export function isWithinHours(days: DayInput[], closures: ClosedDays[], now: number): boolean {
  const today = todayInIst(now);
  if (isClosedOn(today, closures)) return false;
  const hours = period(days[weekdayIndex(today)]!);
  const minute = minutesInIst(now);
  return hours !== null && hours[0] <= minute && minute < hours[1];
}

/** ISO time at which it opens next after now, or null when no day is open in the next year. */
export function nextOpening(
  days: DayInput[],
  closures: ClosedDays[],
  now: number = Date.now()
): string | null {
  const today = todayInIst(now);
  for (let ahead = 0; ahead <= 400; ahead++) {
    const date = addDays(today, ahead);
    const hours = period(days[weekdayIndex(date)]!);
    if (!hours || isClosedOn(date, closures)) continue;
    if (ahead === 0 && hours[0] <= minutesInIst(now)) continue;
    const time = [Math.floor(hours[0] / 60), hours[0] % 60]
      .map((n) => String(n).padStart(2, '0'))
      .join(':');
    return `${date}T${time}:00+05:30`;
  }
  return null;
}
