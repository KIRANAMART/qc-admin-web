export const ROLES_PATH = '/dashboard/access/roles';
export const USERS_PATH = '/dashboard/access/users';

export const roleHref = (id: string) => `${ROLES_PATH}/${id}`;
export const duplicateHref = (id: string) => `${ROLES_PATH}/new?from=${encodeURIComponent(id)}`;
export const usersWithRoleHref = (id: string) => `${USERS_PATH}?role=${encodeURIComponent(id)}`;
