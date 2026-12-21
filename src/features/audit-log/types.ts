import type { components } from '@kiranamart/api-admin';

// Shapes come from the generated /admin/v1 client (KAN-46); never hand-written.
export type AuditEntry = components['schemas']['AuditEntryResource'];

/** One changed field as the backend stores it: {"field": {"from": ..., "to": ...}}. */
export interface FieldChange {
  from: unknown;
  to: unknown;
}

/** What the page passes down about the signed-in admin (from requireAccess on the server). */
export interface AuditViewer {
  isSuperAdmin: boolean;
  permissions: string[];
}
