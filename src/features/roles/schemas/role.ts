import { z } from 'zod';
import type { components } from '@kiranamart/api-admin';
import { SCOPE_LEVELS } from '../lib/format';
import type { Role } from '../types';

/** IAM-W3.2 create / edit role. One schema for both (shared form). */
export const roleSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter a role name')
    .min(3, 'Role name must be 3-40 characters')
    .max(40, 'Role name must be 3-40 characters'),
  description: z.string().trim().max(120, 'Description can be at most 120 characters'),
  scopeLevel: z.enum(SCOPE_LEVELS),
  permissions: z.array(z.string()).min(1, 'Tick at least one permission')
});

export type RoleInput = z.infer<typeof roleSchema>;

export const emptyRole: RoleInput = {
  name: '',
  description: '',
  scopeLevel: 'city',
  permissions: []
};

/** Form values for editing a role. */
export function roleToInput(role: Role): RoleInput {
  return {
    name: role.name,
    description: role.description ?? '',
    scopeLevel: role.scope_level,
    permissions: role.permissions ?? []
  };
}

/** "Duplicate to customise": same permissions and scope, name "<name> (copy)" (max 40). */
export function duplicateInput(role: Role): RoleInput {
  const suffix = ' (copy)';
  return {
    ...roleToInput(role),
    name: `${role.name.slice(0, 40 - suffix.length)}${suffix}`
  };
}

type RoleBody = components['schemas']['CreateRoleRequest'];

/** Body for POST /access/roles and PATCH /access/roles/{id}. */
export function toRoleBody(input: RoleInput): RoleBody {
  const description = input.description.trim();
  return {
    name: input.name.trim(),
    description: description === '' ? null : description,
    scope_level: input.scopeLevel,
    permissions: input.permissions as RoleBody['permissions']
  };
}

/** Backend field names -> form field names, for 422 errors. */
export const SERVER_FIELD: Record<string, keyof RoleInput> = {
  name: 'name',
  description: 'description',
  scope_level: 'scopeLevel',
  permissions: 'permissions'
};
