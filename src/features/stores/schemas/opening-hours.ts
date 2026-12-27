import { z } from 'zod';
import type { components } from '@kiranamart/api-admin';
import type { StoreTimings } from '../types';

export const WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday'
] as const;

/** 00:00, 00:15 ... 23:45: the steps the backend accepts. */
export const QUARTER_HOURS = Array.from({ length: 96 }, (_, i) =>
  [Math.floor(i / 4), (i % 4) * 15].map((n) => String(n).padStart(2, '0')).join(':')
);

/** One row of the form. The times stay when a day is closed or 24 h, so switching back keeps them. */
export interface DayInput {
  open: boolean;
  allDay: boolean;
  opensAt: string;
  closesAt: string;
}

/** Monday to Sunday. */
export type HoursInput = { days: DayInput[] };

export const DAY_MINUTES = 24 * 60;

export function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours! * 60 + minutes!;
}

/** 00:00 as closing time is midnight at the end of that day. */
export const closingMinutes = (time: string) => toMinutes(time) || DAY_MINUTES;

/** What is wrong with one day, and in which of its two fields. */
export function dayProblem(
  day: DayInput
): { message: string; opensAt: boolean; closesAt: boolean } | null {
  if (!day.open || day.allDay) return null;
  if (!day.opensAt && !day.closesAt) {
    return { message: 'Pick an opening and a closing time', opensAt: true, closesAt: true };
  }
  if (!day.opensAt) return { message: 'Pick an opening time', opensAt: true, closesAt: false };
  if (!day.closesAt) return { message: 'Pick a closing time', opensAt: false, closesAt: true };
  if (closingMinutes(day.closesAt) <= toMinutes(day.opensAt)) {
    return {
      message: 'Closing time must be after opening time. For the whole night use 24 h.',
      opensAt: true,
      closesAt: true
    };
  }
  return null;
}

/** STR-W3.2 opening hours, same rules as the backend's SaveOpeningHoursRequest. */
export const hoursSchema = z
  .object({
    days: z.array(
      z.object({
        open: z.boolean(),
        allDay: z.boolean(),
        opensAt: z.string(),
        closesAt: z.string()
      })
    )
  })
  .superRefine(({ days }, ctx) => {
    days.forEach((day, i) => {
      const problem = dayProblem(day);
      if (problem) ctx.addIssue({ code: 'custom', path: ['days', i], message: problem.message });
    });
    if (days.every((day) => !day.open)) {
      ctx.addIssue({ code: 'custom', path: ['days'], message: 'At least one day must be open.' });
    }
  });

/** Saved hours, or seven open days without times for a new store. */
export function hoursToInput(hours: StoreTimings['hours']): HoursInput {
  return {
    days: WEEKDAYS.map((_, i) => {
      const day = hours?.days.find(({ weekday }) => weekday === i + 1);
      return {
        open: day?.mode !== 'closed',
        allDay: day?.mode === 'all_day',
        opensAt: day?.opens_at ?? '',
        closesAt: day?.closes_at ?? ''
      };
    })
  };
}

type Day = components['schemas']['SaveOpeningHoursRequest']['days'][number];

export const toDays = ({ days }: HoursInput): Day[] =>
  days.map((day, i) => {
    const weekday = i + 1;
    if (!day.open) return { weekday, mode: 'closed', opens_at: null, closes_at: null };
    if (day.allDay) return { weekday, mode: 'all_day', opens_at: null, closes_at: null };
    return { weekday, mode: 'hours', opens_at: day.opensAt, closes_at: day.closesAt };
  });
