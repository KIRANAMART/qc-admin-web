import { can } from '@/lib/rbac/can';

// Action codes from the backend permission catalog (IAM-B3: module.entry.action).
export const AUDIT_PERMISSIONS = {
  view: 'access.audit.view',
  /**
   * CSV export (IAM-W4 default) - the backend endpoint is not built yet. The matrix has no "export"
   * column, so making an export is "create" (as for reports.exports.create); KAN-172 registry check.
   */
  export: 'access.audit.create'
} as const;

/** The actor filter lists staff users, which needs access.users.view. */
export const canListStaff = (permissions: readonly string[]) =>
  can(permissions, 'access.users.view');
