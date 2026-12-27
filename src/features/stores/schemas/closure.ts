import { format, parseISO } from 'date-fns';
import { z } from 'zod';
import type { components } from '@kiranamart/api-admin';
import { todayInIst } from '@/features/audit-log/lib/url-state';
import type { StoreClosure } from '../types';

export const MAX_DAYS_AHEAD = 365;
export const MAX_DAYS_LONG = 30;
const DAY_MS = 24 * 3600 * 1000;

/** YYYY-MM-DD of a day picked in the calendar. */
export const toDay = (date: Date) => format(date, 'yyyy-MM-dd');

export const addDays = (day: string, count: number) =>
  new Date(Date.parse(day) + count * DAY_MS).toISOString().slice(0, 10);

/** Both days count. */
export const daysLong = (from: string, to: string) =>
  (Date.parse(to) - Date.parse(from)) / DAY_MS + 1;

const squish = (text: string) => text.trim().replace(/\s+/g, ' ');

/** STR-W3.2 closure, one schema for add and edit. `savedStart`: a running closure keeps its first day. */
export const closureSchema = (savedStart?: string, now?: number) => {
  const today = todayInIst(now);
  const last = addDays(today, MAX_DAYS_AHEAD);
  const range = `Pick a day from today up to ${MAX_DAYS_AHEAD} days ahead`;
  return z
    .object({
      name: z
        .string()
        .transform(squish)
        .pipe(z.string().min(2, 'Enter 2 to 40 letters').max(40, 'Enter 2 to 40 letters')),
      startsOn: z.date('Pick the first day'),
      endsOn: z.date('Pick the last day')
    })
    .superRefine((input, ctx) => {
      const [from, to] = [toDay(input.startsOn), toDay(input.endsOn)];
      const wrong = (path: 'startsOn' | 'endsOn', message: string) =>
        ctx.addIssue({ code: 'custom', path: [path], message });
      if (from !== savedStart && (from < today || from > last)) return wrong('startsOn', range);
      if (to < from) return wrong('endsOn', 'The last day must be the first day or later');
      if (to < today || to > last) return wrong('endsOn', range);
      if (daysLong(from, to) > MAX_DAYS_LONG) {
        wrong('endsOn', `A closure can be at most ${MAX_DAYS_LONG} days long`);
      }
    });
};

export interface ClosureInput {
  name: string;
  startsOn: Date | undefined;
  endsOn: Date | undefined;
}

export const closureToInput = (closure: StoreClosure | null): ClosureInput => ({
  name: closure?.name ?? '',
  startsOn: closure ? parseISO(closure.starts_on) : undefined,
  endsOn: closure ? parseISO(closure.ends_on) : undefined
});

export type ClosureBody = components['schemas']['AddClosureRequest'];

/** Null while a day is still missing. */
export const toClosureBody = ({ name, startsOn, endsOn }: ClosureInput): ClosureBody | null =>
  startsOn && endsOn
    ? { name: squish(name), starts_on: toDay(startsOn), ends_on: toDay(endsOn) }
    : null;

/** Closures of one store may not share a day. `self` is the one being edited. */
export const overlappingClosure = (body: ClosureBody, closures: StoreClosure[], self?: string) =>
  closures.find(
    (other) =>
      other.id !== self && other.starts_on <= body.ends_on && other.ends_on >= body.starts_on
  );
