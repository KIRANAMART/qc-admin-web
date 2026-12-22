'use client';

import { Button, TableHead } from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';

export interface SortState<By extends string> {
  by: By;
  direction: 'asc' | 'desc';
}

/** Column header that sorts a server-side list; the direction is read out by screen readers. */
export function SortHead<By extends string>({
  by,
  label,
  sort,
  onSort,
  className
}: {
  by: By;
  label: string;
  sort: SortState<By>;
  onSort: (by: By) => void;
  className?: string;
}) {
  const active = sort.by === by;
  const Icon = !active
    ? Icons.chevronsUpDown
    : sort.direction === 'asc'
      ? Icons.chevronUp
      : Icons.chevronDown;
  return (
    <TableHead
      className={className}
      aria-sort={active ? (sort.direction === 'asc' ? 'ascending' : 'descending') : undefined}
    >
      <Button variant='ghost' size='sm' className='-mx-2' onClick={() => onSort(by)}>
        {label}
        <Icon className='size-4' aria-hidden='true' />
      </Button>
    </TableHead>
  );
}
