import type { components } from '@kiranamart/api-admin';

// Shapes come from the generated /admin/v1 client (KAN-46); never hand-written.
export type StaffUser = components['schemas']['StaffUserResource'];
export type StaffStatus = components['schemas']['StaffStatus'];
export type StaffRole = components['schemas']['RoleResource'];
export type StaffScope = StaffUser['scope'];

/** What the pages pass down about the signed-in admin (from requireAccess on the server). */
export interface Viewer {
  id: string;
  /** Super admins see full mobile numbers (IAM-W2.1); others see them masked. */
  isSuperAdmin: boolean;
  permissions: string[];
}
