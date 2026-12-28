import type { components } from '@kiranamart/api-admin';

export type RateBody = components['schemas']['SaveRateRequest'];

/** The vendor in the form, before its rate is loaded. */
export interface PickedVendor {
  id: string;
  name: string;
  number: string;
}
