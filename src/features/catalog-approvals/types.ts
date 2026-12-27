import type { components } from '@kiranamart/api-admin';

// Shapes come from the generated /admin/v1 client (KAN-46); never hand-written.
export type RequestListItem = components['schemas']['ProductRequestListItemResource'];
export type ProductRequest = components['schemas']['ProductRequestResource'];
export type ProductMatch = components['schemas']['ProductMatchResource'];
export type CatalogMatch = components['schemas']['CatalogMatch'];
export type RequestStatus = components['schemas']['ProductRequestStatus'];
export type RejectReason = components['schemas']['ProductRequestRejectReason'];
export type ApproveBody = components['schemas']['ApproveProductRequestRequest'];
export type MergeBody = components['schemas']['MergeProductRequestRequest'];
export type RejectBody = components['schemas']['RejectProductRequestRequest'];
export type RequestSize = ProductRequest['sizes'][number];
export type RequestPhoto = ProductRequest['photos'][number];

/** What the signed-in admin may do with product requests (worked out on the server page). */
export interface RequestAbilities {
  /** Also needs the "All cities" scope: every city shares one catalog. */
  canDecide: boolean;
  canViewCategories: boolean;
  canViewProducts: boolean;
  canViewVendors: boolean;
}
