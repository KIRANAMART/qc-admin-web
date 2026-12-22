import type { components } from '@kiranamart/api-admin';

// Shapes come from the generated /admin/v1 client (KAN-46); never hand-written.
type Schemas = components['schemas'];
export type VendorApplication = Schemas['VendorApplicationResource'];
export type VendorApplicationListItem = Schemas['VendorApplicationListItemResource'];
export type VendorApplicationEvent = Schemas['VendorApplicationEventResource'];
export type VendorApplicationDocument = Schemas['VendorApplicationDocumentResource'];
export type ApplicationStatus = Schemas['VendorApplicationStatus'];
export type DocumentType = Schemas['DocumentType'];
export type DocumentMark = Schemas['DocumentMark'];
export type DeliveryMode = Schemas['DeliveryMode'];
export type BusinessType = Schemas['BusinessType'];
export type ProductGroup = Schemas['ProductGroup'];
export type AddressProofType = Schemas['AddressProofType'];
export type ChangeItem = Schemas['ChangeItem'];
export type ChangeReason = Schemas['ChangeReason'];
export type RejectReason = Schemas['RejectReason'];

/** The statuses staff can see: a draft belongs to the vendor until it is sent. */
export type ReviewStatus = Exclude<ApplicationStatus, 'draft'>;

/** What the signed-in admin may see around the applications (worked out on the server page). */
export interface ApplicationAbilities {
  /** Works in more than one city and may list them: shows the City filter. */
  canFilterCities: boolean;
}

export type Decision = 'approve' | 'request-changes' | 'reject';
