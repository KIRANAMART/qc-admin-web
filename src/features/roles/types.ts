import type { components } from '@kiranamart/api-admin';

// Shapes come from the generated /admin/v1 client (KAN-46); never hand-written.
export type Role = components['schemas']['RoleResource'];
export type ScopeLevel = Role['scope_level'];

/** One module of the permission matrix (GET /access/permissions, IAM-B3). */
export interface PermissionModule {
  key: string;
  title: string;
  actions: string[];
  entries: { key: string; title: string; permissions: string[] }[];
}

/** What the pages pass down about the signed-in admin (from requireAccess on the server). */
export interface RoleViewer {
  id: string;
  isSuperAdmin: boolean;
  permissions: string[];
}
