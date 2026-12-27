import type { components } from '@kiranamart/api-admin';

// Shapes come from the generated /admin/v1 client (KAN-46); never hand-written.
export type ProductListItem = components['schemas']['ProductListItemResource'];
export type Product = components['schemas']['ProductResource'];
export type ProductStatus = components['schemas']['ProductStatus'];
export type ProductBody = components['schemas']['CreateProductRequest'];
export type PackUnit = components['schemas']['PackUnit'];
export type SoldAs = components['schemas']['SoldAs'];
export type LabelRole = components['schemas']['LabelRole'];

/** What the signed-in admin may do on the product screens (worked out on the server page). */
export interface ProductAbilities {
  /** These three also need the "All cities" scope: every city shares one catalog. */
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canViewHistory: boolean;
  canImport: boolean;
  /** The masters a product points to: for filters, pickers and links. */
  canViewCategories: boolean;
  canViewBrands: boolean;
  canViewTax: boolean;
  /** "Add brand" and "Add tax class" in the product form. */
  canCreateBrand: boolean;
  canCreateTax: boolean;
}
