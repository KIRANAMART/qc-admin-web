'use client';

import { useEffect, useId, useState } from 'react';
import {
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@kiranamart/ui-web';
import { ACTION_FILTERS, MODULE_LABELS } from '../lib/format';
import { RANGE_LABELS, RANGES, type AuditFilters, type Range } from '../lib/url-state';

const ANY = '__any';
export const SYSTEM_ACTOR = 'system';

interface Option {
  value: string;
  label: string;
}

const MODULE_OPTIONS: Option[] = Object.entries(MODULE_LABELS).map(([value, label]) => ({
  value,
  label
}));

function FilterSelect({
  label,
  anyLabel,
  value,
  options,
  onChange
}: {
  label: string;
  anyLabel: string;
  value: string | null;
  options: Option[];
  onChange: (value: string | null) => void;
}) {
  const items = [{ value: ANY, label: anyLabel }, ...options];
  const id = useId();
  return (
    <div className='flex min-w-40 flex-col gap-1'>
      <Label id={id} className='text-muted-foreground text-xs'>
        {label}
      </Label>
      <Select
        items={items}
        value={value ?? ANY}
        onValueChange={(next) => onChange(next === null || next === ANY ? null : String(next))}
      >
        <SelectTrigger aria-labelledby={id} className='w-full' data-active={value !== null}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

/**
 * IAM-W4.1 filters: actor (staff in your scope + System), module, action, date range
 * (Today / 7 / 30 days / custom, max 90 days) and an exact record id. Desktop shows them in a
 * row; mobile shows the same fields in a bottom sheet.
 */
export function AuditFilterFields({
  filters,
  actors,
  windowError,
  onChange
}: {
  filters: AuditFilters;
  actors: Option[];
  windowError: string | null;
  onChange: (patch: Partial<AuditFilters>) => void;
}) {
  const ids = { from: useId(), to: useId(), record: useId() };
  const [record, setRecord] = useState(filters.record);

  // Keep the box in step with the URL (Clear filters, back button): adjust during render.
  const [committed, setCommitted] = useState(filters.record);
  if (committed !== filters.record) {
    setCommitted(filters.record);
    setRecord(filters.record);
  }

  // Exact id search: wait until typing stops before changing the URL.
  useEffect(() => {
    if (record === filters.record) return;
    const timer = setTimeout(() => onChange({ record }), 300);
    return () => clearTimeout(timer);
  }, [record, filters.record, onChange]);

  const actorOptions = [{ value: SYSTEM_ACTOR, label: 'System (jobs, webhooks)' }, ...actors];
  // A shared link can name a staff user who is not in the first page of options.
  if (filters.actor && !actorOptions.some((o) => o.value === filters.actor)) {
    actorOptions.push({ value: filters.actor, label: `Staff user ${filters.actor.slice(0, 8)}…` });
  }

  return (
    <div className='flex flex-col gap-3 md:flex-row md:flex-wrap md:items-end'>
      <FilterSelect
        label='Actor'
        anyLabel='Anyone'
        value={filters.actor}
        options={actorOptions}
        onChange={(actor) => onChange({ actor })}
      />
      <FilterSelect
        label='Module'
        anyLabel='All modules'
        value={filters.module}
        options={MODULE_OPTIONS}
        onChange={(module_) => onChange({ module: module_ })}
      />
      <FilterSelect
        label='Action'
        anyLabel='All actions'
        value={filters.action}
        options={ACTION_FILTERS}
        onChange={(action) => onChange({ action })}
      />
      <FilterSelect
        label='Date'
        anyLabel={RANGE_LABELS['7d']}
        value={filters.range === '7d' ? null : filters.range}
        options={RANGES.filter((r) => r !== '7d').map((r) => ({
          value: r,
          label: RANGE_LABELS[r]
        }))}
        onChange={(range) => onChange({ range: (range ?? '7d') as Range })}
      />
      {filters.range === 'custom' && (
        <div className='flex flex-col gap-1'>
          <div className='flex gap-2'>
            <div className='flex flex-col gap-1'>
              <Label htmlFor={ids.from} className='text-muted-foreground text-xs'>
                From
              </Label>
              <Input
                id={ids.from}
                type='date'
                value={filters.from ?? ''}
                onChange={(e) => onChange({ from: e.target.value || null })}
              />
            </div>
            <div className='flex flex-col gap-1'>
              <Label htmlFor={ids.to} className='text-muted-foreground text-xs'>
                To
              </Label>
              <Input
                id={ids.to}
                type='date'
                value={filters.to ?? ''}
                onChange={(e) => onChange({ to: e.target.value || null })}
              />
            </div>
          </div>
          {windowError && (
            <p role='alert' className='text-destructive text-xs'>
              {windowError}
            </p>
          )}
        </div>
      )}
      <div className='flex min-w-56 flex-1 flex-col gap-1'>
        <Label htmlFor={ids.record} className='text-muted-foreground text-xs'>
          Record id
        </Label>
        <Input
          id={ids.record}
          type='search'
          placeholder='Exact id of the changed record'
          value={record}
          onChange={(e) => setRecord(e.target.value)}
        />
      </div>
    </div>
  );
}
