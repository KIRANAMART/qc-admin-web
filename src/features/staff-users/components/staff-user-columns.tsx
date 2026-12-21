import Link from 'next/link';
import { buttonVariants, type DataTableColumn } from '@kiranamart/ui-web';
import { cn } from '@/lib/utils';
import { displayPhone, lastLoginLabel, rolesLabel, scopeLabel } from '../lib/format';
import { USERS_PATH } from '../lib/paths';
import type { StaffUser, Viewer } from '../types';
import { StaffUserStatusBadge } from './staff-user-status-badge';

function NameCell({ user }: { user: StaffUser }) {
  return (
    <div className='flex flex-col'>
      <Link href={`${USERS_PATH}/${user.id}`} className='font-medium hover:underline'>
        {user.name}
      </Link>
      <span className='text-muted-foreground text-xs'>{user.email}</span>
    </div>
  );
}

function EditCell({ user }: { user: StaffUser }) {
  return (
    <Link
      href={`${USERS_PATH}/${user.id}/edit`}
      className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }))}
      aria-label={`Edit ${user.name}`}
    >
      Edit
    </Link>
  );
}

/** IAM-W2.1 columns: name + email, mobile (masked unless super admin), roles, scope, status, last login. */
export function staffUserColumns(viewer: Viewer, canEdit: boolean): DataTableColumn<StaffUser>[] {
  const columns: DataTableColumn<StaffUser>[] = [
    { id: 'name', header: 'Name', cell: (user) => <NameCell user={user} /> },
    {
      id: 'mobile',
      header: 'Mobile',
      cell: (user) => displayPhone(user.phone, !viewer.isSuperAdmin)
    },
    { id: 'roles', header: 'Roles', cell: (user) => rolesLabel(user.roles) },
    { id: 'scope', header: 'Scope', cell: (user) => scopeLabel(user.scope) },
    {
      id: 'status',
      header: 'Status',
      cell: (user) => <StaffUserStatusBadge status={user.status} />
    },
    { id: 'last_login', header: 'Last login', cell: (user) => lastLoginLabel(user.last_login_at) }
  ];
  if (canEdit)
    columns.push({ id: 'actions', header: 'Actions', cell: (user) => <EditCell user={user} /> });
  return columns;
}
