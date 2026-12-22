import type { IndianState } from '../types';

/** The 28 states and 8 union territories the backend accepts, A to Z. */
export const INDIAN_STATES = [
  'Andaman and Nicobar Islands',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Lakshadweep',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal'
] as const satisfies readonly IndianState[];

// Type check only: fails to compile when the API gets a state that is missing above.
type Missing = Exclude<IndianState, (typeof INDIAN_STATES)[number]>;
export const ALL_STATES_LISTED: [Missing] extends [never] ? true : Missing = true;

export const isIndianState = (value: string): value is IndianState =>
  (INDIAN_STATES as readonly string[]).includes(value);
