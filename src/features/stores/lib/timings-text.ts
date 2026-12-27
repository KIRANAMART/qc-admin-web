import { todayInIst } from '@/features/audit-log/lib/url-state';
import { daysLong } from '../schemas/closure';
import { WEEKDAYS, type DayInput } from '../schemas/opening-hours';
import type { Store, StoreClosure, StoreTimings } from '../types';
import { opensText, switchText } from './opening-text';
import { isWithinHours, nextOpening, weekdayIndex } from './week';

const date = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC'
});

/** "26 Jan 2027" */
export const dayText = (day: string) => date.format(new Date(day));

/** "26 Jan 2027", "30 to 31 Mar 2027", "30 Mar to 1 Apr 2027" */
export function daysText({
  starts_on: from,
  ends_on: to
}: Pick<StoreClosure, 'starts_on' | 'ends_on'>) {
  if (from === to) return dayText(from);
  const [day, month, year] = dayText(from).split(' ');
  const [, lastMonth, lastYear] = dayText(to).split(' ');
  if (year !== lastYear) return `${dayText(from)} to ${dayText(to)}`;
  return month === lastMonth ? `${day} to ${dayText(to)}` : `${day} ${month} to ${dayText(to)}`;
}

/** "Closed all day" / "Closed 2 days" / "Closed now, 2 days" */
export function closureLength(closure: StoreClosure, now: number = Date.now()): string {
  const days = daysLong(closure.starts_on, closure.ends_on);
  if (isRunning(closure, now)) return days === 1 ? 'Closed today' : `Closed now, ${days} days`;
  return days === 1 ? 'Closed all day' : `Closed ${days} days`;
}

export const isRunning = (closure: StoreClosure, now: number = Date.now()) =>
  closure.starts_on <= todayInIst(now) && closure.ends_on >= todayInIst(now);

/** "06:00 to 00:00", "Open 24 hours", "Closed all day" */
export function hoursText(day: DayInput): string {
  if (!day.open) return 'Closed all day';
  return day.allDay ? 'Open 24 hours' : `${day.opensAt} to ${day.closesAt}`;
}

export interface TimingsLine {
  tone: 'plain' | 'warning';
  title: string;
  text: string;
}

/** The line above both cards: what the hours, the closures and the switch mean right now. */
export function timingsLine(
  { store, hours, closures, now: state }: StoreTimings,
  details: Pick<Store, 'status' | 'setup' | 'city'> | undefined,
  now: number = Date.now()
): TimingsLine {
  if (!hours || !state) {
    return {
      tone: 'plain',
      title: 'No hours yet.',
      text: store.status === 'setup' ? 'Set them to finish the store setup.' : ''
    };
  }
  if (state.closure_name) {
    const next = state.opens_at
      ? store.status === 'open'
        ? `Takes orders again ${opensText(state.opens_at, now)}.`
        : 'The store is also switched off.'
      : '';
    return { tone: 'warning', title: `Closed today for ${state.closure_name}.`, text: next };
  }
  // Without the store details (no right to see them) only the hours can be told.
  const { title, text } = switchText(
    details ?? {
      status: store.status,
      setup: { service_area: true, timings: true },
      city: { id: '', name: '', status: 'live' }
    },
    state,
    now
  );
  const planned = closures.find((closure) => closure.starts_on > todayInIst(now));
  const next = planned ? ` Next closure: ${planned.name}, ${daysText(planned)}.` : '';
  return { tone: 'plain', title: `${title}.`, text: `${text}${next}` };
}

/** "The store takes orders again at 06:00 tomorrow." */
export const againText = (iso: string | null, now: number = Date.now()) =>
  iso ? `The store takes orders again ${opensText(iso, now)}.` : '';

/** The question before hours that stop a store that takes orders now; null when they don't. */
export function stopsNowText(
  days: DayInput[],
  closures: StoreClosure[],
  now: number = Date.now()
): string | null {
  if (isWithinHours(days, closures, now)) return null;
  const index = weekdayIndex(todayInIst(now));
  const [name, day] = [WEEKDAYS[index]!, days[index]!];
  const reason = day.open
    ? `The new ${name} hours are ${hoursText(day)}`
    : `${name} is now a closed day`;
  const again = againText(nextOpening(days, closures, now), now);
  return `${reason}, so new orders stop now. Orders in progress will still be delivered. ${again}`.trim();
}

/** What removing a closure means for its days. */
export function removeText(
  closure: StoreClosure,
  days: DayInput[] | null,
  now: number = Date.now()
): string {
  if (isRunning(closure, now)) {
    return 'The closure ends now. The store takes orders in its normal hours again.';
  }
  if (closure.starts_on !== closure.ends_on || !days) {
    return `The store will take orders in its normal hours again on ${daysText(closure)}.`;
  }
  const day = days[weekdayIndex(closure.starts_on)]!;
  return day.open
    ? `The store will take orders on ${dayText(closure.starts_on)} in its normal hours, ${hoursText(day).replace('Open ', '')}.`
    : `${WEEKDAYS[weekdayIndex(closure.starts_on)]} is a closed day in the opening hours, so the store stays closed on ${dayText(closure.starts_on)}.`;
}
