'use client';

import Link from 'next/link';
import { buttonVariants } from '@kiranamart/ui-web';
import { LoadError } from '@/features/staff-users/components/load-error';
import { ApiError } from '@/lib/api/api-error';
import { cn } from '@/lib/utils';
import { usePermissionCatalog } from '../api/use-permission-catalog';
import { useRole } from '../api/use-role';
import { ROLES_PATH } from '../lib/paths';
import { roleAbilities } from '../lib/permissions';
import type { RoleViewer } from '../types';
import { RoleForm, type RoleFormMode } from './role-form';
import { RoleLoading } from './role-loading';

/** /roles/[id]: custom roles are edited here; system roles (or no edit right) are read only. */
export function RoleEditor({ id, viewer }: { id: string; viewer: RoleViewer }) {
  const catalog = usePermissionCatalog();
  const role = useRole(id);
  const abilities = roleAbilities(viewer.permissions);

  if (catalog.isPending || role.isPending) return <RoleLoading />;
  if (role.isError) {
    if (role.error instanceof ApiError && role.error.status === 404) return <RoleNotFound />;
    return <LoadError what='this role' error={role.error} onRetry={() => void role.refetch()} />;
  }
  if (catalog.isError) {
    return (
      <LoadError what='permissions' error={catalog.error} onRetry={() => void catalog.refetch()} />
    );
  }

  const mode: RoleFormMode = role.data.is_system
    ? { kind: 'readonly', role: role.data, reason: 'system' }
    : abilities.canEdit
      ? { kind: 'edit', role: role.data }
      : { kind: 'readonly', role: role.data, reason: 'no-edit' };
  // key: a saved role re-mounts the form with the saved values (Save changes off again).
  return (
    <RoleForm
      key={role.data.updated_at}
      mode={mode}
      catalog={catalog.data}
      viewer={viewer}
      canCreate={abilities.canCreate}
    />
  );
}

function RoleNotFound() {
  return (
    <div className='flex flex-col items-start gap-3'>
      <h2 className='text-xl font-semibold'>Role not found</h2>
      <p className='text-muted-foreground text-sm'>It may have been deleted.</p>
      <Link href={ROLES_PATH} className={cn(buttonVariants({ variant: 'outline' }))}>
        Back to roles
      </Link>
    </div>
  );
}
