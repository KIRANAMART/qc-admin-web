'use client';

import { useCallback, useState } from 'react';
import { useQueryStates } from 'nuqs';
import {
  Button,
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@kiranamart/ui-web';
import { LoadError } from '@/features/staff-users/components/load-error';
import { useActorOptions } from '../api/use-actor-options';
import { useAuditLog } from '../api/use-audit-log';
import { canListStaff } from '../lib/permissions';
import {
  auditUrlState,
  hasActiveFilters,
  rangeLabel,
  timeWindow,
  todayInIst,
  type AuditFilters
} from '../lib/url-state';
import type { AuditViewer } from '../types';
import { AuditEntryDrawer } from './audit-entry-drawer';
import { AuditFilterFields } from './audit-filters';
import { AuditLogTable } from './audit-log-table';

/** IAM-W4.1 audit log list + IAM-W4.2 entry drawer. Read only: no edit, delete or bulk actions. */
export function AuditLogView({ viewer }: { viewer: AuditViewer }) {
  const [url, setUrl] = useQueryStates(auditUrlState, { history: 'replace' });
  const [sheetOpen, setSheetOpen] = useState(false);
  const staffVisible = canListStaff(viewer.permissions);
  const actors = useActorOptions(staffVisible);

  const filters: AuditFilters = {
    actor: url.actor,
    module: url.module,
    action: url.action,
    range: url.range,
    from: url.from,
    to: url.to,
    record: url.record
  };
  const timeWin = timeWindow(filters);
  const list = useAuditLog(
    {
      actor: url.actor,
      module: url.module,
      action: url.action,
      record: url.record,
      from: timeWin.ok ? timeWin.from : undefined,
      to: timeWin.ok ? timeWin.to : undefined,
      cursor: url.cursor
    },
    timeWin.ok
  );

  // Any filter change starts again at the newest entries.
  const changeFilters = useCallback(
    (patch: Partial<AuditFilters>) => {
      const next: Record<string, string | null> = { cursor: null };
      for (const [key, value] of Object.entries(patch)) {
        next[key] = value === '' || value === '7d' ? null : (value as string | null);
      }
      if (patch.range === 'custom' && !url.from) {
        const today = todayInIst();
        next.from = today;
        next.to = today;
      }
      if (patch.range && patch.range !== 'custom') {
        next.from = null;
        next.to = null;
      }
      void setUrl(next);
    },
    [setUrl, url.from]
  );

  const clearFilters = () =>
    void setUrl({ actor: null, module: null, action: null, record: null, cursor: null });

  const entries = list.data?.data ?? [];
  const meta = list.data?.meta;
  const filtered = hasActiveFilters(filters);
  const activeCount = [url.actor, url.module, url.action, url.record || null].filter(
    Boolean
  ).length;
  const index = entries.findIndex((e) => e.id === url.entry);
  const neighbours = {
    prev: index > 0 ? entries[index - 1]!.id : null,
    next: index >= 0 && index < entries.length - 1 ? entries[index + 1]!.id : null
  };

  const fields = (
    <AuditFilterFields
      filters={filters}
      actors={actors.data ?? []}
      windowError={timeWin.ok ? null : timeWin.message}
      onChange={changeFilters}
    />
  );

  let body;
  if (!timeWin.ok) {
    body = null;
  } else if (list.isError && !list.data) {
    body = (
      <LoadError what='the audit log' error={list.error} onRetry={() => void list.refetch()} />
    );
  } else if (!list.isPending && entries.length === 0) {
    body = filtered ? (
      <Empty
        title='No entries match these filters'
        text={`Nothing matches in ${rangeLabel(filters).toLowerCase()}. Widen the date range or clear filters.`}
        action='Clear filters'
        onAction={clearFilters}
      />
    ) : url.range === 'today' ? (
      <Empty
        title='No activity today yet'
        text='Changes made in the admin portal and by system jobs show up here within a few seconds.'
        action='Show last 7 days'
        onAction={() => changeFilters({ range: '7d' })}
      />
    ) : (
      <Empty
        title='No activity in this period'
        text='Nothing was recorded in the chosen dates. Try a wider date range.'
        action={url.range === '30d' ? undefined : 'Show last 30 days'}
        onAction={() => changeFilters({ range: '30d' })}
      />
    );
  } else {
    body = (
      <div className='flex flex-col gap-3'>
        <AuditLogTable
          entries={entries}
          loading={list.isPending}
          dimmed={list.isPlaceholderData}
          onOpen={(entry) => void setUrl({ entry }, { history: 'push' })}
        />
        <div className='flex items-center justify-between gap-2 text-sm'>
          <span className='text-muted-foreground' role='status'>
            {list.isPending
              ? 'Loading…'
              : `${entries.length} ${entries.length === 1 ? 'entry' : 'entries'} on this page · ${rangeLabel(filters)} · newest first`}
          </span>
          <div className='flex gap-2'>
            <Button
              variant='outline'
              size='sm'
              disabled={!meta?.prev_cursor}
              onClick={() => void setUrl({ cursor: meta?.prev_cursor ?? null })}
            >
              Previous
            </Button>
            <Button
              variant='outline'
              size='sm'
              disabled={!meta?.next_cursor}
              onClick={() => void setUrl({ cursor: meta?.next_cursor ?? null })}
            >
              Next
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className='flex flex-col gap-4'>
      <div className='hidden items-end gap-3 md:flex'>
        <div className='flex-1'>{fields}</div>
        {filtered && (
          <Button variant='ghost' onClick={clearFilters}>
            Clear filters
          </Button>
        )}
      </div>

      <div className='flex items-center gap-2 md:hidden'>
        <span className='text-muted-foreground flex-1 text-sm'>{rangeLabel(filters)}</span>
        <Button variant='outline' onClick={() => setSheetOpen(true)}>
          {activeCount > 0 ? `Filters (${activeCount})` : 'Filters'}
        </Button>
      </div>
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side='bottom' className='max-h-[85vh] overflow-y-auto md:hidden'>
          <SheetHeader>
            <SheetTitle>Filters</SheetTitle>
          </SheetHeader>
          <div className='px-4'>{fields}</div>
          <SheetFooter className='flex-row gap-2'>
            {filtered && (
              <Button variant='ghost' onClick={clearFilters}>
                Clear filters
              </Button>
            )}
            <Button className='flex-1' onClick={() => setSheetOpen(false)}>
              Show results
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {body}

      <AuditEntryDrawer
        id={url.entry}
        neighbours={neighbours}
        canOpenStaff={staffVisible}
        onClose={() => void setUrl({ entry: null })}
        onMove={(entry) => void setUrl({ entry })}
      />
    </div>
  );
}

function Empty({
  title,
  text,
  action,
  onAction
}: {
  title: string;
  text: string;
  action?: string;
  onAction: () => void;
}) {
  return (
    <div className='flex flex-col items-center gap-2 rounded-lg border border-dashed px-6 py-12 text-center'>
      <p className='font-medium'>{title}</p>
      <p className='text-muted-foreground max-w-md text-sm'>{text}</p>
      {action && (
        <Button variant='outline' size='sm' onClick={onAction}>
          {action}
        </Button>
      )}
    </div>
  );
}
