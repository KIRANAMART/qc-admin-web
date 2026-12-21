'use client';

import { LoadError } from '@/features/staff-users/components/load-error';
import { usePermissionCatalog } from '../api/use-permission-catalog';
import { useRole } from '../api/use-role';
import { normalizePermissions } from '../lib/matrix';
import { duplicateInput, emptyRole } from '../schemas/role';
import type { RoleViewer } from '../types';
import { RoleForm } from './role-form';
import { RoleLoading } from './role-loading';

/** /roles/new, or /roles/new?from=<id> for "Duplicate" (copies scope + permissions). */
export function RoleCreate({ viewer, fromId }: { viewer: RoleViewer; fromId: string | null }) {
  const catalog = usePermissionCatalog();
  const source = useRole(fromId);

  if (catalog.isPending || (fromId !== null && source.isPending)) return <RoleLoading />;
  if (catalog.isError) {
    return (
      <LoadError what='permissions' error={catalog.error} onRetry={() => void catalog.refetch()} />
    );
  }
  if (fromId !== null && source.isError) {
    return (
      <LoadError
        what='the role to copy'
        error={source.error}
        onRetry={() => void source.refetch()}
      />
    );
  }
  const initial = source.data ? duplicateInput(source.data) : emptyRole;
  return (
    <RoleForm
      mode={{
        kind: 'create',
        initial: {
          ...initial,
          permissions: normalizePermissions(initial.permissions, catalog.data)
        }
      }}
      catalog={catalog.data}
      viewer={viewer}
      canCreate
    />
  );
}
