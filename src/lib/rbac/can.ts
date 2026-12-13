// Permission check (KAN-57). A permission list may hold exact codes (`orders.cancel`),
// module wildcards (`orders.*`) or `*` for everything.

export function can(permissions: readonly string[], permission: string): boolean {
  if (permissions.includes('*') || permissions.includes(permission)) return true;
  const moduleKey = permission.split('.')[0];
  return permissions.includes(`${moduleKey}.*`);
}
