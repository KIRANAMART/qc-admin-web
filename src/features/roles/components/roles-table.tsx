'use client';

import Link from 'next/link';
import { parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { useEffect, useState } from 'react';
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Input,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@kiranamart/ui-web';
import { useRouter } from 'next/navigation';
import { Icons } from '@/components/icons';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { LoadError } from '@/features/staff-users/components/load-error';
import { useRoleList } from '../api/use-role-list';
import {
  filterRoles,
  formatDate,
  rolesSummary,
  SCOPE_LEVEL_LABELS,
  sortRoles,
  type RoleTypeFilter
} from '../lib/format';
import { duplicateHref, roleHref, usersWithRoleHref } from '../lib/paths';
import { roleAbilities } from '../lib/permissions';
import type { Role, RoleViewer } from '../types';
import { DeleteRoleDialog } from './delete-role-dialog';
import { RoleTypeBadge } from './role-type-badge';

const TYPES = ['all', 'system', 'custom'] as const satisfies readonly RoleTypeFilter[];
const TYPE_LABELS: Record<RoleTypeFilter, string> = {
  all: 'Type: All',
  system: 'Type: System',
  custom: 'Type: Custom'
};

// Search and type live in the URL so a filtered list can be shared (IAM-W3.1).
const urlState = {
  q: parseAsString.withDefault(''),
  type: parseAsStringLiteral(TYPES).withDefault('all')
};

/** IAM-W3.1 roles list: no paging (a short list), system roles first, then custom A-Z. */
export function RolesTable({ viewer }: { viewer: RoleViewer }) {
  const [url, setUrl] = useQueryStates(urlState, { history: 'replace' });
  const [search, setSearch] = useState(url.q);
  const [deleting, setDeleting] = useState<Role | null>(null);
  const list = useRoleList();
  const abilities = roleAbilities(viewer.permissions);

  // 300 ms debounce before the search reaches the URL.
  useEffect(() => {
    if (search === url.q) return;
    const timer = setTimeout(() => void setUrl({ q: search || null }), 300);
    return () => clearTimeout(timer);
  }, [search, url.q, setUrl]);

  const hasFilters = url.q !== '' || url.type !== 'all';
  const clear = () => {
    setSearch('');
    void setUrl({ q: null, type: null });
  };

  if (list.isError) {
    return <LoadError what='roles' error={list.error} onRetry={() => void list.refetch()} />;
  }

  const all = list.data ? sortRoles(list.data) : [];
  const rows = filterRoles(all, url.q, url.type);

  return (
    <div className='flex flex-col gap-4'>
      <div className='flex flex-wrap gap-2'>
        <Input
          aria-label='Search roles'
          placeholder='Search role name'
          className='min-w-48 flex-1'
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <NativeSelect
          aria-label='Role type'
          value={url.type}
          onChange={(e) =>
            void setUrl({
              type: e.target.value === 'all' ? null : (e.target.value as RoleTypeFilter)
            })
          }
        >
          {TYPES.map((type) => (
            <NativeSelectOption key={type} value={type}>
              {TYPE_LABELS[type]}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        {hasFilters && (
          <Button variant='ghost' onClick={clear}>
            Clear filters
          </Button>
        )}
      </div>

      {list.isPending ? (
        <RolesSkeleton />
      ) : rows.length === 0 ? (
        url.type === 'custom' && url.q === '' ? (
          <Empty
            title='No custom roles yet'
            text={`${rolesSummary(all)}. Make one with + New role, or duplicate a system role.`}
            action={
              <Button variant='outline' onClick={clear}>
                Show all roles
              </Button>
            }
          />
        ) : (
          <Empty
            title={url.q ? `No roles match "${url.q}"` : 'No roles match these filters'}
            text='Try another name or clear the search.'
            action={
              <Button variant='outline' onClick={clear}>
                Clear search
              </Button>
            }
          />
        )
      ) : (
        <>
          <div className='overflow-x-auto rounded-md border'>
            <Table aria-label='Roles'>
              <TableHeader>
                <TableRow>
                  <TableHead>Role</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Scope level</TableHead>
                  <TableHead>Users</TableHead>
                  <TableHead>Last changed</TableHead>
                  <TableHead>
                    <span className='sr-only'>Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((role) => (
                  <TableRow key={role.id}>
                    <TableCell>
                      <div className='flex flex-col'>
                        <Link
                          href={roleHref(role.id)}
                          className='text-primary font-medium hover:underline'
                        >
                          {role.name}
                        </Link>
                        {role.description && (
                          <span className='text-muted-foreground text-xs'>{role.description}</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <RoleTypeBadge isSystem={role.is_system} />
                    </TableCell>
                    <TableCell>{SCOPE_LEVEL_LABELS[role.scope_level]}</TableCell>
                    <TableCell>
                      {role.users_count > 0 ? (
                        <Link
                          href={usersWithRoleHref(role.id)}
                          className='text-primary underline'
                          aria-label={`${role.users_count} staff users with ${role.name}`}
                        >
                          {role.users_count}
                        </Link>
                      ) : (
                        <span className='text-muted-foreground'>0</span>
                      )}
                    </TableCell>
                    <TableCell>{formatDate(role.updated_at)}</TableCell>
                    <TableCell className='text-right'>
                      <RowMenu
                        role={role}
                        canDuplicate={abilities.canCreate}
                        canDelete={abilities.canDelete && !role.is_system}
                        onDelete={() => setDeleting(role)}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className='text-muted-foreground flex flex-wrap justify-between gap-2 text-sm'>
            <span>{rolesSummary(rows)}</span>
            <span>System roles come with the platform and can only be duplicated.</span>
          </div>
        </>
      )}
      <DeleteRoleDialog role={deleting} onOpenChange={(open) => !open && setDeleting(null)} />
    </div>
  );
}

function RowMenu({
  role,
  canDuplicate,
  canDelete,
  onDelete
}: {
  role: Role;
  canDuplicate: boolean;
  canDelete: boolean;
  onDelete: () => void;
}) {
  const router = useRouter();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant='outline' size='icon' aria-label={`Actions for ${role.name}`} />}
      >
        <Icons.moreHorizontal className='size-4' aria-hidden='true' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end'>
        <DropdownMenuItem onClick={() => router.push(roleHref(role.id))}>
          {role.is_system ? 'Open (read only)' : 'Open'}
        </DropdownMenuItem>
        {canDuplicate && (
          <DropdownMenuItem onClick={() => router.push(duplicateHref(role.id))}>
            Duplicate
          </DropdownMenuItem>
        )}
        {canDelete && (
          <DropdownMenuItem variant='destructive' onClick={onDelete}>
            Delete
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Empty({ title, text, action }: { title: string; text: string; action: React.ReactNode }) {
  return (
    <div className='flex flex-col items-center gap-2 rounded-lg border border-dashed p-10 text-center'>
      <h3 className='text-lg font-semibold'>{title}</h3>
      <p className='text-muted-foreground max-w-md text-sm'>{text}</p>
      {action}
    </div>
  );
}

function RolesSkeleton() {
  return (
    <div role='status' aria-label='Loading roles' className='flex flex-col gap-3'>
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className='h-10' />
      ))}
    </div>
  );
}
