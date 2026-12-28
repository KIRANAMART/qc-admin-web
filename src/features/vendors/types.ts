import type { components } from '@kiranamart/api-admin';

// Shapes come from the generated /admin/v1 client (KAN-46); never hand-written.
type Schemas = components['schemas'];
export type Vendor = Schemas['VendorResource'];
export type VendorListItem = Schemas['VendorListItemResource'];
export type VendorEvent = Schemas['VendorEventResource'];
export type VendorEventType = Schemas['VendorEventType'];
export type VendorLocation = Schemas['VendorLocationResource'];
export type VendorLocationStatus = Schemas['VendorLocationStatus'];
export type VendorPerson = Schemas['VendorPersonResource'];
export type VendorStatus = Schemas['VendorStatus'];
export type SuspendReason = Schemas['SuspendReason'];
export type DeliveryMode = Schemas['DeliveryMode'];
export type ProductGroup = Schemas['ProductGroup'];
export type DayHours = Schemas['DayHoursResource'];

/** What the suspend / reactivate dialog needs; a list row and a full vendor can both be turned into it. */
export interface SwitchableVendor {
  id: string;
  name: string;
  locations: number;
  licenceEndsOn: string | null;
  suspension: VendorEvent | null;
}

export type VendorSwitch = 'suspend' | 'reactivate';

/** What the signed-in admin may do with vendors (worked out on the server page). */
export interface VendorAbilities {
  /** Also sends a new link to an owner whose invite ran out. */
  canEdit: boolean;
  /** Suspend and reactivate. */
  canSwitch: boolean;
  /** Links to the application, and the button to the applications that wait. */
  canViewApplications: boolean;
  canViewLocations: boolean;
  /** Shows "View change history" and "See all" (audit log). */
  canViewHistory: boolean;
  /** Commission is for staff of all cities with a right in Finance. */
  canViewCommission: boolean;
  /** Works in more than one city and may list them: shows the City filter. */
  canFilterCities: boolean;
}

export type VendorTabKey = 'profile' | 'locations' | 'areas' | 'staff';
