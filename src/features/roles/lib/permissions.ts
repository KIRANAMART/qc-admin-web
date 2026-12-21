import { can } from '@/lib/rbac/can';

// Action codes from the backend permission catalog (IAM-B3: module.entry.action).
export const ROLE_PERMISSIONS = {
  view: 'access.roles.view',
  create: 'access.roles.create',
  edit: 'access.roles.edit',
  delete: 'access.roles.delete',
  /** Assign roles + data scope to a staff user (M11.4, PUT /access/users/{id}/access). */
  assignAccess: 'access.scope.edit'
} as const;

export interface RoleAbilities {
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
}

export function roleAbilities(permissions: readonly string[]): RoleAbilities {
  return {
    canCreate: can(permissions, ROLE_PERMISSIONS.create),
    canEdit: can(permissions, ROLE_PERMISSIONS.edit),
    canDelete: can(permissions, ROLE_PERMISSIONS.delete)
  };
}

export const canAssignAccess = (permissions: readonly string[]) =>
  can(permissions, ROLE_PERMISSIONS.assignAccess);
