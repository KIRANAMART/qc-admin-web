import type { components } from '@kiranamart/api-admin';

// Shapes come from the generated /admin/v1 client (KAN-46); never hand-written.
export type FileJob = components['schemas']['FileJobResource'];
export type ImportJob = components['schemas']['ImportResource'];
export type ImportProduct = components['schemas']['ImportProductResource'];
export type ExportBody = components['schemas']['ExportRequest'];
export type ImportMode = ImportJob['mode'];
export type ExportColumns = NonNullable<ExportBody['columns']>;

/** What the signed-in admin may do with files (worked out on the server page). */
export interface ImportAbilities {
  /** Needs the rights of the product form too, and the "All cities" scope. */
  canImport: boolean;
  canViewProducts: boolean;
  canViewCategories: boolean;
  canViewBrands: boolean;
}
