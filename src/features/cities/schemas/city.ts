import { format, isValid, parseISO } from 'date-fns';
import { z } from 'zod';
import type { components } from '@kiranamart/api-admin';
import { todayInIst } from '@/features/audit-log/lib/url-state';
import { isIndianState } from '../lib/states';
import { CITY_STATUSES } from '../lib/format';
import type { City } from '../types';

/** Calendar day without time zone: 2027-01-15. */
export const toDay = (date: Date) => format(date, 'yyyy-MM-dd');

const coordinate = (min: number, max: number) =>
  z
    .string()
    .trim()
    .refine((text) => {
      const value = Number(text);
      return /^\d+(\.\d+)?$/.test(text) && value >= min && value <= max;
    }, 'Enter a point inside India');

/**
 * STR-W1.2 create / edit city, one schema for both (same rules as the backend's CityRequest).
 * `savedLaunch` is the date already stored: it may be in the past as long as it isn't changed.
 */
export const citySchema = (savedLaunch: string | null = null) =>
  z.object({
    name: z
      .string()
      .trim()
      .min(2, 'Enter 2 to 60 letters')
      .max(60, 'Enter 2 to 60 letters')
      // Empty is fine here: the length rule above already has a message for it.
      .regex(/^(\p{L}[\p{L}\p{M} .-]*)?$/u, 'Use letters, spaces, . and - only'),
    state: z.string().refine(isIndianState, 'Pick a state'),
    code: z
      .string()
      .trim()
      .regex(/^[A-Za-z]{3}$/, 'Use exactly 3 letters'),
    status: z.enum(CITY_STATUSES),
    expectedLaunch: z
      .custom<Date | undefined>((value) => value === undefined || value instanceof Date)
      .refine((date) => {
        if (!date) return true;
        const day = toDay(date);
        return day === savedLaunch || day >= todayInIst();
      }, 'Pick today or a later date'),
    latitude: coordinate(6, 38),
    longitude: coordinate(68, 98)
  });

export interface CityInput {
  name: string;
  state: string;
  code: string;
  status: City['status'];
  expectedLaunch: Date | undefined;
  latitude: string;
  longitude: string;
}

export const emptyCity: CityInput = {
  name: '',
  state: '',
  code: '',
  status: 'coming_soon',
  expectedLaunch: undefined,
  latitude: '',
  longitude: ''
};

export function cityToInput(city: City): CityInput {
  const launch = city.expected_launch_on ? parseISO(city.expected_launch_on) : undefined;
  return {
    name: city.name,
    state: city.state,
    code: city.code,
    status: city.status,
    expectedLaunch: launch && isValid(launch) ? launch : undefined,
    latitude: String(city.latitude),
    longitude: String(city.longitude)
  };
}

/** The fields create and update share. */
export function toCityBody(input: CityInput): components['schemas']['CreateCityRequest'] {
  if (!isIndianState(input.state)) throw new Error('The form was sent without a valid state');
  return {
    name: input.name.trim(),
    state: input.state,
    code: input.code.trim().toUpperCase(),
    expected_launch_on: input.expectedLaunch ? toDay(input.expectedLaunch) : null,
    latitude: Number(input.latitude),
    longitude: Number(input.longitude)
  };
}

/** Backend field names -> form field names, for validation errors. */
export const SERVER_FIELD: Partial<Record<string, keyof CityInput>> = {
  name: 'name',
  state: 'state',
  code: 'code',
  status: 'status',
  expected_launch_on: 'expectedLaunch',
  latitude: 'latitude',
  longitude: 'longitude'
};
