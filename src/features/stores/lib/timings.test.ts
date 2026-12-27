import { describe, expect, it } from 'vitest';
import { closureSchema, overlappingClosure, toClosureBody } from '../schemas/closure';
import {
  dayProblem,
  hoursSchema,
  hoursToInput,
  QUARTER_HOURS,
  toDays,
  type DayInput
} from '../schemas/opening-hours';
import { closure, store, timings } from '../test-utils';
import { closureLength, daysText, removeText, stopsNowText, timingsLine } from './timings-text';
import { isWithinHours, nextOpening, weekdayIndex } from './week';

const day = (overrides: Partial<DayInput> = {}): DayInput => ({
  open: true,
  allDay: false,
  opensAt: '06:00',
  closesAt: '00:00',
  ...overrides
});
const week = (overrides: Record<number, Partial<DayInput>> = {}) =>
  Array.from({ length: 7 }, (_, i) => day(overrides[i]));
const messages = (days: DayInput[]) =>
  hoursSchema.safeParse({ days }).error?.issues.map(({ path, message }) => [path, message]) ?? [];
// Tuesday 22 Dec 2026, 18:40 in India.
const NOW = Date.parse('2026-12-22T18:40:00+05:30');

describe('opening hours', () => {
  it('needs opening before closing; 00:00 is the end of the day', () => {
    expect(messages(week())).toEqual([]);
    expect(messages(week({ 1: { opensAt: '22:00', closesAt: '06:00' } }))).toEqual([
      [['days', 1], 'Closing time must be after opening time. For the whole night use 24 h.']
    ]);
    expect(dayProblem(day({ closesAt: '06:00' }))).toMatchObject({ closesAt: true });
    expect(dayProblem(day({ closesAt: '' }))?.message).toBe('Pick a closing time');
    expect(dayProblem(day({ opensAt: '' }))).toMatchObject({ opensAt: true, closesAt: false });
  });

  it('closed and 24 h days need no times, but one day must be open', () => {
    const blank = { opensAt: '', closesAt: '' };
    expect(messages(week({ 2: { ...blank, allDay: true }, 6: { ...blank, open: false } }))).toEqual(
      []
    );
    expect(messages(Array.from({ length: 7 }, () => day({ open: false })))).toEqual([
      [['days'], 'At least one day must be open.']
    ]);
  });

  it('sends all seven weekdays, and reads them back', () => {
    const days = toDays({ days: week({ 4: { allDay: true }, 6: { open: false } }) });
    expect(days.map(({ weekday }) => weekday)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(days[0]).toMatchObject({ mode: 'hours', opens_at: '06:00', closes_at: '00:00' });
    expect(days[4]).toMatchObject({ mode: 'all_day', opens_at: null });
    expect(days[6]).toMatchObject({ mode: 'closed', closes_at: null });
    expect(toDays(hoursToInput(timings().hours))).toEqual(timings().hours!.days);
    expect(hoursToInput(null).days[0]).toEqual(day({ opensAt: '', closesAt: '' }));
    expect(QUARTER_HOURS).toHaveLength(96);
  });
});

describe('week', () => {
  it('knows the Indian day and minute', () => {
    expect(weekdayIndex('2026-12-22')).toBe(1);
    expect(isWithinHours(week(), [], NOW)).toBe(true);
    // 00:30 on Wednesday in India is still Tuesday in UTC.
    const night = Date.parse('2026-12-23T00:30:00+05:30');
    expect(isWithinHours(week({ 2: { allDay: true } }), [], night)).toBe(true);
    expect(isWithinHours(week({ 1: { allDay: true } }), [], night)).toBe(false);
  });

  it('finds the next opening past closed days and closures', () => {
    expect(nextOpening(week(), [], NOW)).toBe('2026-12-23T06:00:00+05:30');
    const days = week({ 2: { open: false }, 4: { opensAt: '08:15' } });
    const thursday = closure({ starts_on: '2026-12-24', ends_on: '2026-12-24' });
    expect(nextOpening(days, [thursday], NOW)).toBe('2026-12-25T08:15:00+05:30');
    expect(
      nextOpening(
        week().map((d) => ({ ...d, open: false })),
        [],
        NOW
      )
    ).toBeNull();
  });
});

describe('closures', () => {
  const parse = (from: string, to: string, savedStart?: string) => {
    const [startsOn, endsOn] = [from, to].map((d) => new Date(`${d}T00:00:00`));
    const result = closureSchema(savedStart, NOW).safeParse({ name: 'Holi', startsOn, endsOn });
    return result.error?.issues[0]?.message;
  };

  it('from today to a year ahead, at most 30 days', () => {
    expect(parse('2026-12-22', '2026-12-22')).toBeUndefined();
    expect(parse('2026-12-21', '2026-12-22')).toMatch(/from today up to 365 days/);
    // A running closure keeps its first day.
    expect(parse('2026-12-20', '2026-12-22', '2026-12-20')).toBeUndefined();
    expect(parse('2027-12-22', '2027-12-22')).toBeUndefined();
    expect(parse('2027-12-23', '2027-12-23')).toMatch(/365/);
    expect(parse('2027-01-10', '2027-01-09')).toMatch(/first day or later/);
    expect(parse('2027-01-01', '2027-01-30')).toBeUndefined();
    expect(parse('2027-01-01', '2027-01-31')).toMatch(/at most 30 days/);
  });

  it('needs a name and both days', () => {
    const empty = { name: ' a ', startsOn: undefined, endsOn: undefined };
    const result = closureSchema(undefined, NOW).safeParse(empty);
    expect(result.error?.issues.map(({ message }) => message)).toEqual([
      'Enter 2 to 40 letters',
      'Pick the first day',
      'Pick the last day'
    ]);
    expect(toClosureBody(empty)).toBeNull();
  });

  it('may not share a day with another one', () => {
    const body = { name: 'Repair', starts_on: '2027-01-25', ends_on: '2027-01-26' };
    expect(overlappingClosure(body, [closure()])?.name).toBe('Republic Day');
    expect(overlappingClosure(body, [closure()], 'c1')).toBeUndefined();
    expect(overlappingClosure({ ...body, ends_on: '2027-01-25' }, [closure()])).toBeUndefined();
  });

  it('reads as days', () => {
    const days = (starts_on: string, ends_on: string) => daysText({ starts_on, ends_on });
    expect(days('2027-01-26', '2027-01-26')).toBe('26 Jan 2027');
    expect(days('2027-03-30', '2027-03-31')).toBe('30 to 31 Mar 2027');
    expect(days('2027-03-30', '2027-04-01')).toBe('30 Mar to 1 Apr 2027');
    expect(days('2026-12-31', '2027-01-01')).toBe('31 Dec 2026 to 1 Jan 2027');
    expect(closureLength(closure(), NOW)).toBe('Closed all day');
    expect(closureLength(closure({ starts_on: '2026-12-22', ends_on: '2026-12-23' }), NOW)).toBe(
      'Closed now, 2 days'
    );
  });

  it('says what removing one means', () => {
    expect(removeText(closure(), week(), NOW)).toBe(
      'The store will take orders on 26 Jan 2027 in its normal hours, 06:00 to 00:00.'
    );
    expect(removeText(closure(), week({ 1: { open: false } }), NOW)).toMatch(/stays closed/);
    const running = closure({ starts_on: '2026-12-22', ends_on: '2026-12-24' });
    expect(removeText(running, week(), NOW)).toMatch(/^The closure ends now/);
  });
});

describe('texts', () => {
  it('asks only when the new hours stop the orders of today', () => {
    expect(stopsNowText(week(), [], NOW)).toBeNull();
    expect(stopsNowText(week({ 1: { closesAt: '17:00' } }), [], NOW)).toBe(
      'The new Tuesday hours are 06:00 to 17:00, so new orders stop now. Orders in progress will still be delivered. The store takes orders again at 06:00 tomorrow.'
    );
    expect(stopsNowText(week({ 1: { open: false } }), [], NOW)).toMatch(/^Tuesday is now a closed/);
  });

  it('the line above the cards', () => {
    const data = { ...timings(), closures: [closure()] };
    expect(timingsLine(data, store(), NOW)).toEqual({
      tone: 'plain',
      title: 'Taking orders.',
      text: 'Open now, until 00:00 today. Next closure: Republic Day, 26 Jan 2027.'
    });
    const closed = timings({
      within_hours: false,
      closure_name: 'Christmas',
      opens_at: '2026-12-23T00:30:00+00:00'
    });
    expect(timingsLine(closed, store(), NOW)).toEqual({
      tone: 'warning',
      title: 'Closed today for Christmas.',
      text: 'Takes orders again at 06:00 tomorrow.'
    });
    const none = { ...timings(), hours: null, now: null };
    expect(timingsLine(none, undefined, NOW).title).toBe('No hours yet.');
  });
});
