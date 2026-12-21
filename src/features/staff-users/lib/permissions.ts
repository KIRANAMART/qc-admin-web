import { can } from '@/lib/rbac/can';

// Action codes from the backend permission catalog (IAM-B3: module.entry.action).
// "delete" on staff users means deactivate / reactivate; nobody hard-deletes staff.
export const STAFF_USER_PERMISSIONS = {
  view: 'access.users.view',
  create: 'access.users.create',
  edit: 'access.users.edit',
  deactivate: 'access.users.delete'
} as const;

export interface StaffUserAbilities {
  canCreate: boolean;
  canEdit: boolean;
  canDeactivate: boolean;
}

export function staffUserAbilities(permissions: readonly string[]): StaffUserAbilities {
  return {
    canCreate: can(permissions, STAFF_USER_PERMISSIONS.create),
    canEdit: can(permissions, STAFF_USER_PERMISSIONS.edit),
    canDeactivate: can(permissions, STAFF_USER_PERMISSIONS.deactivate)
  };
}
