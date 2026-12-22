import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { city } from '../test-utils';
import { citySchema, cityToInput, emptyCity, toCityBody, type CityInput } from './city';

const valid: CityInput = {
  ...emptyCity,
  name: 'Kolkata',
  state: 'West Bengal',
  code: 'ccu',
  latitude: '22.5726',
  longitude: '88.3639'
};

const errorsOf = (input: CityInput, savedLaunch?: string) => {
  const result = citySchema(savedLaunch).safeParse(input);
  return result.success
    ? {}
    : Object.fromEntries(result.error.issues.map((i) => [i.path[0], i.message]));
};

describe('citySchema (STR-W1.2)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // 22 Dec 2026, 01:00 in India, still 21 Dec in UTC.
    vi.setSystemTime(new Date('2026-12-21T19:30:00Z'));
  });
  afterEach(() => vi.useRealTimers());

  it('accepts a full city and an empty launch date', () => {
    expect(errorsOf(valid)).toEqual({});
  });

  it('shows the wireframe messages', () => {
    expect(
      errorsOf({ ...valid, name: 'B', state: '', code: 'B1', latitude: '95.0', longitude: '' })
    ).toEqual({
      name: 'Enter 2 to 60 letters',
      state: 'Pick a state',
      code: 'Use exactly 3 letters',
      latitude: 'Enter a point inside India',
      longitude: 'Enter a point inside India'
    });
  });

  it('shows one message for an empty name', () => {
    const result = citySchema().safeParse({ ...valid, name: '' });
    expect(result.error?.issues.map((i) => i.message)).toEqual(['Enter 2 to 60 letters']);
  });

  it('takes today or later in Indian time, or the date that is already saved', () => {
    const on = (day: number) => ({ ...valid, expectedLaunch: new Date(2026, 11, day) });
    expect(errorsOf(on(22))).toEqual({});
    expect(errorsOf(on(21))).toEqual({ expectedLaunch: 'Pick today or a later date' });
    expect(errorsOf(on(21), '2026-12-21')).toEqual({});
  });
});

describe('city form values', () => {
  it('sends capitals, numbers and a plain date', () => {
    expect(
      toCityBody({ ...valid, name: ' Kolkata ', expectedLaunch: new Date(2027, 2, 15) })
    ).toEqual({
      name: 'Kolkata',
      state: 'West Bengal',
      code: 'CCU',
      expected_launch_on: '2027-03-15',
      latitude: 22.5726,
      longitude: 88.3639
    });
  });

  it('keeps the launch date the same day after loading and saving', () => {
    const input = cityToInput(city({ expected_launch_on: '2027-01-15' }));
    expect(toCityBody(input).expected_launch_on).toBe('2027-01-15');
  });
});
