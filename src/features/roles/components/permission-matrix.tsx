'use client';

import { Fragment, useState } from 'react';
import {
  Button,
  Checkbox,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import {
  ACTION_LABELS,
  ACTIONS,
  canGrant,
  columnCell,
  countModulePermissions,
  entryCell,
  moduleAllCell,
  moduleCell,
  permissionCode,
  toggleColumn,
  toggleEntry,
  toggleModule,
  toggleModuleAll,
  type CellState
} from '../lib/matrix';
import type { PermissionModule } from '../types';

interface Props {
  catalog: PermissionModule[];
  value: string[];
  onChange?: (next: string[]) => void;
  /** System roles and users without access.roles.edit see the matrix read only. */
  readOnly?: boolean;
  /** Codes the viewer may grant (GrantGuard); everything when omitted. */
  viewerPermissions?: readonly string[];
  invalid?: boolean;
}

/**
 * IAM-W3.2 permission matrix: modules x View / Create / Edit / Delete / Approve + All.
 * Rows expand to their sub-modules; column headers toggle the whole column.
 */
export function PermissionMatrix({
  catalog,
  value,
  onChange,
  readOnly = false,
  viewerPermissions = ['*'],
  invalid = false
}: Props) {
  const granted = new Set(value);
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const { on, total } = countModulePermissions(granted, catalog);
  const emit = (next: Set<string>) => onChange?.([...next].toSorted());

  // A whole module / column is only editable when the viewer may grant every code in it.
  const allowed = (codes: string[]) =>
    !readOnly && codes.every((code) => canGrant(viewerPermissions, code));

  const toggleRow = (key: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  return (
    <div className='flex flex-col gap-2'>
      <div className='flex flex-wrap items-center justify-between gap-2 text-sm'>
        <span className='text-muted-foreground' data-testid='matrix-count'>
          {on} of {total} module permissions on
        </span>
        <div className='flex gap-1'>
          <Button
            type='button'
            variant='ghost'
            size='sm'
            onClick={() => setOpen(new Set(catalog.map((m) => m.key)))}
          >
            Expand all
          </Button>
          <Button type='button' variant='ghost' size='sm' onClick={() => setOpen(new Set())}>
            Collapse all
          </Button>
        </div>
      </div>
      <div
        className={
          invalid ? 'border-destructive overflow-x-auto rounded-md border' : 'overflow-x-auto'
        }
      >
        <Table aria-label='Permission matrix'>
          <TableHeader>
            <TableRow>
              <TableHead className='min-w-56'>Module</TableHead>
              {ACTIONS.map((action) => {
                const state = columnCell(granted, catalog, action);
                const codes = catalog.flatMap((m) => moduleCodes(m, action));
                return (
                  <TableHead key={action} className='text-center'>
                    <div className='flex flex-col items-center gap-1'>
                      <span>{ACTION_LABELS[action]}</span>
                      <Cell
                        state={state}
                        label={`${ACTION_LABELS[action]} for every module`}
                        disabled={!allowed(codes)}
                        onChange={(checked) =>
                          emit(toggleColumn(granted, catalog, action, checked))
                        }
                      />
                    </div>
                  </TableHead>
                );
              })}
              <TableHead className='text-center'>All</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {catalog.map((mod) => {
              const expanded = open.has(mod.key);
              return (
                <Fragment key={mod.key}>
                  <TableRow>
                    <TableCell>
                      <button
                        type='button'
                        className='flex items-center gap-1 font-medium'
                        aria-expanded={expanded}
                        onClick={() => toggleRow(mod.key)}
                      >
                        {expanded ? (
                          <Icons.chevronDown className='size-4' aria-hidden='true' />
                        ) : (
                          <Icons.chevronRight className='size-4' aria-hidden='true' />
                        )}
                        {mod.title}
                        <span className='text-muted-foreground text-xs font-normal'>
                          ({mod.entries.length})
                        </span>
                      </button>
                    </TableCell>
                    {ACTIONS.map((action) => (
                      <TableCell key={action} className='text-center'>
                        <Cell
                          state={moduleCell(granted, mod, action)}
                          label={`${mod.title} ${ACTION_LABELS[action]}`}
                          disabled={!allowed(moduleCodes(mod, action))}
                          onChange={(checked) => emit(toggleModule(granted, mod, action, checked))}
                        />
                      </TableCell>
                    ))}
                    <TableCell className='text-center'>
                      <Cell
                        state={moduleAllCell(granted, mod)}
                        label={`${mod.title} all actions`}
                        disabled={!allowed(moduleCodes(mod))}
                        onChange={(checked) => emit(toggleModuleAll(granted, mod, checked))}
                      />
                    </TableCell>
                  </TableRow>
                  {expanded &&
                    mod.entries.map((entry) => (
                      <TableRow key={entry.key} className='bg-muted/40'>
                        <TableCell className='text-muted-foreground pl-10'>{entry.title}</TableCell>
                        {ACTIONS.map((action) => (
                          <TableCell key={action} className='text-center'>
                            <Cell
                              state={entryCell(granted, mod, entry.key, action)}
                              label={`${mod.title} / ${entry.title} ${ACTION_LABELS[action]}`}
                              disabled={!allowed([permissionCode(mod.key, entry.key, action)])}
                              onChange={(checked) =>
                                emit(toggleEntry(granted, mod, entry.key, action, checked))
                              }
                            />
                          </TableCell>
                        ))}
                        <TableCell />
                      </TableRow>
                    ))}
                </Fragment>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function Cell({
  state,
  label,
  disabled,
  onChange
}: {
  state: CellState;
  label: string;
  disabled: boolean;
  onChange: (checked: boolean) => void;
}) {
  if (state === 'na') {
    return (
      <span className='text-muted-foreground' aria-label={`${label}: not available`}>
        –
      </span>
    );
  }
  // ui-web's Checkbox has no "mixed" look yet (it shows a plain tick), so a partial row is an
  // empty box with a "Some" note: clicking it ticks the whole row / column.
  const partial = state === 'partial';
  return (
    <span className='inline-flex flex-col items-center'>
      <Checkbox
        aria-label={partial ? `${label} (some sub-modules)` : label}
        checked={state === 'on'}
        disabled={disabled}
        onCheckedChange={() => onChange(state !== 'on')}
      />
      {partial && (
        <span aria-hidden='true' className='text-muted-foreground text-[10px] leading-3'>
          Some
        </span>
      )}
    </span>
  );
}

const moduleCodes = (mod: PermissionModule, action?: string) =>
  mod.entries.flatMap((entry) =>
    entry.permissions.filter((code) => !action || code.endsWith(`.${action}`))
  );
