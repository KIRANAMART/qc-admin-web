import type { components } from '@kiranamart/api-admin';

// Shapes come from the generated /admin/v1 client (KAN-46); never hand-written.
export type CatalogStatus = components['schemas']['CatalogStatus'];
export type CatalogImage = components['schemas']['ImageSummaryResource'];
export type ImagePurpose = components['schemas']['ImagePurpose'];

/** The parts of the catalog; also the middle part of their permission codes. */
export type CatalogMaster = 'categories' | 'brands' | 'attributes' | 'tax' | 'products' | 'media';

/** What the signed-in admin may do with one kind of catalog master (worked out on the server page). */
export interface CatalogAbilities {
  /** These three also need the "All cities" scope: every city shares one catalog. */
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  /** Shows "View 12 products". */
  canViewProducts: boolean;
  /** Shows "View change history" (audit log). */
  canViewHistory: boolean;
}
