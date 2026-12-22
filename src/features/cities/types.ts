import type { components } from '@kiranamart/api-admin';

// Shapes come from the generated /admin/v1 client (KAN-46); never hand-written.
export type City = components['schemas']['CityResource'];
export type CityStatus = components['schemas']['CityStatus'];
export type IndianState = components['schemas']['IndianState'];

/** What the signed-in admin may do with cities (worked out on the server page). */
export interface CityAbilities {
  /** Needs stores.cities.create and the "All cities" scope: a city head can't add a city. */
  canCreate: boolean;
  canEdit: boolean;
  /** Shows "View change history" (audit log). */
  canViewHistory: boolean;
}
