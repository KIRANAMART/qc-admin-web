'use client';

import Link from 'next/link';
import type { KeyboardEvent, ReactNode } from 'react';
import {
  Button,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  Skeleton,
  buttonVariants,
  toast
} from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { USERS_PATH } from '@/features/staff-users/lib/paths';
import { ApiError } from '@/lib/api/api-error';
import { useAuditEntry } from '../api/use-audit-entry';
import {
  actorLabel,
  describeUserAgent,
  formatWhenFull,
  moduleLabel,
  subjectLabel,
  toChanges
} from '../lib/format';
import { recordHref } from '../lib/paths';
import type { AuditEntry } from '../types';
import { AuditActionBadge } from './audit-action-badge';
import { AuditChanges } from './audit-changes';

/**
 * IAM-W4.2 entry drawer, opened by ?entry=<id> (shareable). Read only: entries are append-only.
 * Esc / x close; Up / Down move to the previous / next entry on the current page.
 */
export function AuditEntryDrawer({
  id,
  neighbours,
  canOpenStaff,
  onClose,
  onMove
}: {
  id: string | null;
  neighbours: { prev: string | null; next: string | null };
  canOpenStaff: boolean;
  onClose: () => void;
  onMove: (id: string) => void;
}) {
  const onKeyDown = (event: KeyboardEvent) => {
    const target =
      event.key === 'ArrowUp'
        ? neighbours.prev
        : event.key === 'ArrowDown'
          ? neighbours.next
          : null;
    if (target) {
      event.preventDefault();
      onMove(target);
    }
  };

  return (
    <Sheet open={id !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side='right'
        className='w-full gap-0 overflow-y-auto sm:max-w-xl'
        onKeyDown={onKeyDown}
        aria-label='Audit entry'
      >
        {id !== null && <EntryBody id={id} canOpenStaff={canOpenStaff} />}
      </SheetContent>
    </Sheet>
  );
}

function EntryBody({ id, canOpenStaff }: { id: string; canOpenStaff: boolean }) {
  const entry = useAuditEntry(id);

  if (entry.isError && !entry.data) {
    const error = entry.error;
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <>
        <SheetHeader>
          <SheetTitle>{notFound ? 'Entry not found' : "Couldn't load this entry"}</SheetTitle>
          <SheetDescription>Audit entry {id}</SheetDescription>
        </SheetHeader>
        <div className='flex flex-col gap-3 px-4'>
          <AuthBanner
            tone='error'
            requestId={error instanceof ApiError ? error.requestId : undefined}
          >
            {notFound
              ? "This entry doesn't exist or is outside your access scope."
              : "Couldn't load the audit entry."}
          </AuthBanner>
          {!notFound && (
            <div>
              <Button variant='outline' onClick={() => void entry.refetch()}>
                Retry
              </Button>
            </div>
          )}
        </div>
      </>
    );
  }

  if (!entry.data) {
    return (
      <>
        <SheetHeader>
          <SheetTitle className='sr-only'>Loading audit entry</SheetTitle>
          <Skeleton className='h-5 w-24' />
          <Skeleton className='h-6 w-64' />
          <Skeleton className='h-4 w-48' />
        </SheetHeader>
        <div className='grid grid-cols-2 gap-3 px-4' data-testid='entry-skeleton'>
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className='h-8' />
          ))}
        </div>
      </>
    );
  }

  return <EntryDetails entry={entry.data} canOpenStaff={canOpenStaff} />;
}

function Meta({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className='flex min-w-0 flex-col gap-0.5'>
      <dt className='text-muted-foreground text-xs'>{label}</dt>
      <dd className='text-sm break-words'>{children}</dd>
    </div>
  );
}

function EntryDetails({ entry, canOpenStaff }: { entry: AuditEntry; canOpenStaff: boolean }) {
  const actor = actorLabel(entry);
  const href = recordHref(entry.subject_type, entry.subject_id);
  const copy = async () => {
    if (!entry.request_id) return;
    await navigator.clipboard.writeText(entry.request_id);
    toast.success('Request id copied');
  };

  return (
    <>
      <SheetHeader className='gap-2'>
        <div>
          <AuditActionBadge action={entry.action} />
        </div>
        <SheetTitle>
          {subjectLabel(entry.subject_type)} · {entry.subject_id}
        </SheetTitle>
        <SheetDescription>
          {moduleLabel(entry.module)} · {formatWhenFull(entry.created_at)}
        </SheetDescription>
      </SheetHeader>

      <div className='flex flex-col gap-5 px-4 pb-6'>
        <dl className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
          <Meta label='Actor'>
            {entry.actor && canOpenStaff ? (
              <Link
                href={`${USERS_PATH}/${encodeURIComponent(entry.actor.id)}`}
                className='text-primary font-medium hover:underline'
              >
                {actor.name}
              </Link>
            ) : (
              <span className='font-medium'>{actor.name}</span>
            )}
            <span className='text-muted-foreground block text-xs'>{actor.sub}</span>
          </Meta>
          <Meta label='Action code'>
            <span className='font-mono text-xs'>{entry.action}</span>
          </Meta>
          <Meta label='IP address'>
            <span className='font-mono text-xs'>{entry.ip_address ?? '-'}</span>
          </Meta>
          <Meta label='Device'>
            <span title={entry.user_agent ?? undefined}>{describeUserAgent(entry.user_agent)}</span>
          </Meta>
          <Meta label='Request id'>
            <span className='font-mono text-xs'>{entry.request_id ?? '-'}</span>
          </Meta>
          <Meta label='Entry id'>
            <span className='font-mono text-xs'>{entry.id}</span>
          </Meta>
          {(entry.city_id || entry.store_id) && (
            <Meta label='Where'>
              {[
                entry.city_id && `City ${entry.city_id}`,
                entry.store_id && `Store ${entry.store_id}`
              ]
                .filter(Boolean)
                .join(', ')}
            </Meta>
          )}
        </dl>

        <AuditChanges changes={toChanges(entry.changes)} reason={entry.reason} />

        <p className='text-muted-foreground text-xs'>
          Passwords, tokens and OTPs are never stored, only that they changed. Entries can&apos;t be
          edited or deleted.
        </p>

        <div className='flex flex-wrap gap-2'>
          {href && !entry.action.endsWith('.deleted') && (
            <Link href={href} className={buttonVariants({ variant: 'outline' })}>
              Open record
            </Link>
          )}
          {entry.request_id && (
            <Button variant='outline' onClick={() => void copy()}>
              Copy request id
            </Button>
          )}
        </div>
      </div>
    </>
  );
}
