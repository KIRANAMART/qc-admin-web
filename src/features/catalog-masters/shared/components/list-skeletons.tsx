import { Skeleton, TableCell, TableRow } from '@kiranamart/ui-web';

/** Grey table rows for the first load. */
export function SkeletonRows({ columns, rows = 7 }: { columns: number; rows?: number }) {
  return Array.from({ length: rows }, (_, row) => (
    <TableRow key={row} data-testid='row-skeleton'>
      {Array.from({ length: columns }, (__, cell) => (
        <TableCell key={cell}>
          <Skeleton className='h-4 w-full max-w-28' />
        </TableCell>
      ))}
    </TableRow>
  ));
}

/** The same for the phone cards. */
export function SkeletonCards({ label }: { label: string }) {
  return (
    <ul aria-label={label} className='flex flex-col gap-2'>
      {Array.from({ length: 5 }, (_, i) => (
        <li key={i} className='flex flex-col gap-2 rounded-lg border p-3'>
          <Skeleton className='h-4 w-32' />
          <Skeleton className='h-3 w-48' />
          <Skeleton className='h-3 w-24' />
        </li>
      ))}
    </ul>
  );
}
