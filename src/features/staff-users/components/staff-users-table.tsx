'use client';

import Link from 'next/link';
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import {
  Button,
  DataTable,
  buttonVariants,
  type DataTableFilter,
  type DataTableQuery
} from '@kiranamart/ui-web';
import { cn } from '@/lib/utils';
import { useRoleOptions } from '../api/use-role-options';
import { useStaffUserList } from '../api/use-staff-user-list';
import { STATUS_LABELS } from '../lib/format';
import { staffUserAbilities } from '../lib/permissions';
import type { StaffStatus, Viewer } from '../types';
import { LoadError } from './load-error';
import { USERS_PATH } from '../lib/paths';
import { staffUserColumns } from './staff-user-columns';

const STATUSES = ['active', 'invited', 'inactive'] as const satisfies readonly StaffStatus[];
const PAGE_SIZES = [10, 20, 50];

// Everything the list shows is in the URL, so a filtered list can be shared (IAM-W2.1).
const urlState = {
  q: parseAsString.withDefault(''),
  status: parseAsStringLiteral(STATUSES),
  role: parseAsString,
  page: parseAsInteger.withDefault(1),
  size: parseAsInteger.withDefault(20)
};

/** The backend filters by one status and one role: keep the last value picked. */
const lastOf = (values: string[] | undefined) =>
  values && values.length > 0 ? values[values.length - 1] : null;

/** IAM-W2.1 staff users list: search, role and status filters, server paging. */
export function StaffUsersTable({ viewer }: { viewer: Viewer }) {
  const [url, setUrl] = useQueryStates(urlState, { history: 'replace' });
  const abilities = staffUserAbilities(viewer.permissions);
  const roles = useRoleOptions();
  const list = useStaffUserList({
    page: url.page,
    perPage: url.size,
    search: url.q,
    status: url.status,
    roleId: url.role
  });

  const query: DataTableQuery = {
    pageIndex: url.page - 1,
    pageSize: url.size,
    sort: null,
    search: url.q,
    filters: { role: url.role ? [url.role] : [], status: url.status ? [url.status] : [] }
  };

  const onQueryChange = (next: DataTableQuery) => {
    const status = lastOf(next.filters.status);
    void setUrl({
      q: next.search || null,
      status: STATUSES.find((s) => s === status) ?? null,
      role: lastOf(next.filters.role),
      page: next.pageIndex + 1 === 1 ? null : next.pageIndex + 1,
      size: next.pageSize === 20 ? null : next.pageSize
    });
  };

  const filters: DataTableFilter[] = [
    {
      id: 'role',
      title: 'Role',
      options: (roles.data ?? []).map((role) => ({ label: role.name, value: role.id }))
    },
    {
      id: 'status',
      title: 'Status',
      options: STATUSES.map((status) => ({ label: STATUS_LABELS[status], value: status }))
    }
  ];

  const columns = staffUserColumns(viewer, abilities.canEdit);

  const filtered = url.q !== '' || url.status !== null || url.role !== null;
  const clearFilters = () => void setUrl({ q: null, status: null, role: null, page: null });

  if (list.isError && !list.data) {
    return <LoadError what='staff users' error={list.error} onRetry={() => void list.refetch()} />;
  }

  return (
    <DataTable
      aria-label='Staff users'
      columns={columns}
      data={list.data?.data ?? []}
      rowCount={list.data?.meta.total ?? 0}
      query={query}
      onQueryChange={onQueryChange}
      getRowId={(user) => user.id}
      loading={list.isFetching}
      filters={filters}
      searchPlaceholder='Search name, email or mobile'
      pageSizeOptions={PAGE_SIZES}
      emptyMessage={
        filtered ? (
          <div className='flex flex-col items-center gap-2 py-6'>
            <p className='font-medium'>No staff users match</p>
            <p className='text-muted-foreground text-sm'>Try another search or filter.</p>
            <Button variant='outline' size='sm' onClick={clearFilters}>
              Clear filters
            </Button>
          </div>
        ) : (
          <div className='flex flex-col items-center gap-2 py-6'>
            <p className='font-medium'>No staff users yet</p>
            <p className='text-muted-foreground text-sm'>
              Add your team so they can sign in to the admin portal.
            </p>
            {abilities.canCreate && (
              <Link href={`${USERS_PATH}/new`} className={cn(buttonVariants({ size: 'sm' }))}>
                Add your first staff user
              </Link>
            )}
          </div>
        )
      }
    />
  );
}
