import type { components } from '@kiranamart/api-admin';

// Shapes come from the generated /admin/v1 client (KAN-46); never hand-written.
type Schemas = components['schemas'];
export type Store = Schemas['StoreResource'];
export type StoreListItem = Schemas['StoreListItemResource'];
export type StoreStatus = Schemas['StoreStatus'];
export type StoreType = Schemas['StoreType'];
export type StoreCloseReason = Schemas['StoreCloseReason'];
export type StoreStatusChange = Schemas['StoreStatusChangeResource'];
export type StoreTimings = Schemas['TimingsResource'];
export type StoreServiceArea = Schemas['ServiceAreaResource'];
export type SavedArea = NonNullable<StoreServiceArea['area']>;
export type NeighbourArea = Schemas['NeighbourAreaResource'];
export type DayHours = Schemas['DayHoursResource'];
export type StoreClosure = Schemas['StoreClosureResource'];

/** What the open / close dialog needs; a list row and a full store both have it. */
export type SwitchableStore = Pick<Store, 'id' | 'name' | 'status' | 'setup'> & {
  city: { name: string };
};

export type SwitchAction = 'open' | 'close';

/** What the signed-in admin may do with stores (worked out on the server page). */
export interface StoreAbilities {
  /** Needs stores.list.create and a whole city in scope: a store manager can't add a store. */
  canCreate: boolean;
  canEdit: boolean;
  /** The open / close switch (stores.timings.edit). */
  canSwitch: boolean;
  /** Shows "View change history" and "See all" (audit log). */
  canViewHistory: boolean;
  /** May load the list of cities, for the filter and the form. */
  canListCities: boolean;
  /** All cities are in scope, so a new one can be added when there is none. */
  allCities: boolean;
  /** The Overview tab; the other tabs then also show the type and the city. */
  canViewStore: boolean;
  canViewTimings: boolean;
  canEditTimings: boolean;
  canViewArea: boolean;
  canEditArea: boolean;
}

/** One tab of the store page that this admin may open. */
export interface StoreTab {
  code: string;
  label: string;
  /** Route from the module registry, with [id] in it. */
  path: string;
}
