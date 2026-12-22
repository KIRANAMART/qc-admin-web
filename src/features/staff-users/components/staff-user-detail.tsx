'use client';

import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Skeleton,
  buttonVariants
} from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { ApiError } from '@/lib/api/api-error';
import { cn } from '@/lib/utils';
import { useStaffUser } from '../api/use-staff-user';
import { displayPhone, formatDateTime, initials, lastLoginLabel, scopeLabel } from '../lib/format';
import { staffUserAbilities } from '../lib/permissions';
import type { StaffUser, Viewer } from '../types';
import { LoadError } from './load-error';
import { ResendInviteButton } from './resend-invite-button';
import { StaffUserStatusBadge } from './staff-user-status-badge';
import { StaffUserStatusDialog } from './staff-user-status-dialog';
import { StaffAccessSheet } from './staff-access-sheet';
import { can } from '@/lib/rbac/can';
import { canAssignAccess } from '@/features/roles/lib/permissions';

import { AUDIT_PATH, USERS_PATH } from '../lib/paths';

/** IAM-W2.3 staff user detail with Edit and Deactivate / Reactivate. */
export function StaffUserDetail({ id, viewer }: { id: string; viewer: Viewer }) {
  const query = useStaffUser(id);

  if (query.isPending) return <DetailSkeleton />;
  if (query.isError) {
    if (query.error instanceof ApiError && query.error.status === 404) {
      return <NotFound requestId={query.error.requestId} />;
    }
    return (
      <LoadError what='this staff user' error={query.error} onRetry={() => void query.refetch()} />
    );
  }
  return <Detail user={query.data} viewer={viewer} />;
}

function Detail({ user, viewer }: { user: StaffUser; viewer: Viewer }) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [accessOpen, setAccessOpen] = useState(false);
  const abilities = staffUserAbilities(viewer.permissions);
  const isSelf = user.id === viewer.id;
  // Nobody changes their own roles or scope (IAM-W3.3).
  const canAccess = canAssignAccess(viewer.permissions) && !isSelf;
  const inactive = user.status === 'inactive';

  return (
    <div className='flex flex-col gap-6'>
      <div className='flex flex-wrap items-center gap-4'>
        <span
          aria-hidden='true'
          className='bg-primary text-primary-foreground flex size-12 items-center justify-center rounded-full font-semibold'
        >
          {initials(user.name)}
        </span>
        <div className='flex min-w-0 flex-1 flex-col'>
          <div className='flex items-center gap-2'>
            <h2 className='truncate text-xl font-semibold'>{user.name}</h2>
            <StaffUserStatusBadge status={user.status} />
          </div>
          <span className='text-muted-foreground text-sm'>{user.email}</span>
        </div>
        <div className='flex flex-wrap gap-2'>
          {abilities.canCreate && user.status === 'invited' && <ResendInviteButton user={user} />}
          {canAccess && (
            <Button variant='outline' onClick={() => setAccessOpen(true)}>
              Roles and access
            </Button>
          )}
          {abilities.canEdit && (
            <Link
              href={`${USERS_PATH}/${user.id}/edit`}
              className={cn(buttonVariants({ variant: 'outline' }))}
            >
              Edit
            </Link>
          )}
          {abilities.canDeactivate && !isSelf && (
            <Button
              variant={inactive ? 'default' : 'destructive'}
              onClick={() => setDialogOpen(true)}
            >
              {inactive ? 'Reactivate' : 'Deactivate'}
            </Button>
          )}
        </div>
      </div>

      {inactive && (
        <AuthBanner tone='warning'>
          Deactivated on {formatDateTime(user.deactivated_at)}
          {user.deactivation_reason ? `. Reason: ${user.deactivation_reason}` : ''}.
        </AuthBanner>
      )}
      {isSelf && (
        <p className='text-muted-foreground text-sm'>
          This is your account. You can&apos;t deactivate yourself or change your own roles.
        </p>
      )}

      <div className='grid gap-4 md:grid-cols-2'>
        <Section title='Profile'>
          <Row label='Email' value={user.email} />
          <Row label='Mobile' value={displayPhone(user.phone, !viewer.isSuperAdmin)} />
          <Row label='Created' value={formatDateTime(user.created_at)} />
          <Row label='Updated' value={formatDateTime(user.updated_at)} />
        </Section>
        <Section title='Roles and scope'>
          <Row
            label='Roles'
            value={
              user.roles.length > 0 ? user.roles.map((role) => role.name).join(', ') : 'No role'
            }
          />
          <Row label='Scope' value={scopeLabel(user.scope)} />
        </Section>
        <Section title='Sign-in'>
          <Row label='Last login' value={lastLoginLabel(user.last_login_at)} />
          <Row label='Invited' value={user.invited_at ? formatDateTime(user.invited_at) : '-'} />
        </Section>
        <Section title='Recent activity'>
          <p className='text-muted-foreground text-sm'>
            {user.last_login_at
              ? 'Changes by and about this user are in the audit log.'
              : 'No activity yet. Actions appear here after the first sign-in.'}
          </p>
          <Link
            href={`${AUDIT_PATH}?actor=${encodeURIComponent(user.id)}`}
            className='text-primary text-sm font-medium hover:underline'
          >
            View all in audit log
          </Link>
        </Section>
      </div>

      {canAccess && (
        <StaffAccessSheet
          user={user}
          canListCities={can(viewer.permissions, 'stores.cities.view')}
          canListStores={can(viewer.permissions, 'stores.list.view')}
          open={accessOpen}
          onOpenChange={setAccessOpen}
        />
      )}
      {abilities.canDeactivate && !isSelf && (
        <StaffUserStatusDialog user={user} open={dialogOpen} onOpenChange={setDialogOpen} />
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className='flex flex-col gap-2'>{children}</dl>
      </CardContent>
    </Card>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className='grid grid-cols-[8rem_1fr] gap-2 text-sm'>
      <dt className='text-muted-foreground'>{label}</dt>
      <dd className='break-words'>{value}</dd>
    </div>
  );
}

function NotFound({ requestId }: { requestId?: string }) {
  // Same text for "doesn't exist" and "outside your city", so nothing leaks (IAM-W2.3).
  return (
    <div className='flex flex-col items-start gap-3'>
      <h2 className='text-xl font-semibold'>Staff user not found</h2>
      <p className='text-muted-foreground text-sm'>
        This link may be wrong, or the user is outside your city.
        {requestId && ` Request id ${requestId}.`}
      </p>
      <Link href={USERS_PATH} className={cn(buttonVariants({ variant: 'outline' }))}>
        Back to staff users
      </Link>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div role='status' aria-label='Loading staff user' className='flex flex-col gap-4'>
      <div className='flex items-center gap-4'>
        <Skeleton className='size-12 rounded-full' />
        <Skeleton className='h-6 w-48' />
      </div>
      <div className='grid gap-4 md:grid-cols-2'>
        <Skeleton className='h-40' />
        <Skeleton className='h-40' />
      </div>
    </div>
  );
}
