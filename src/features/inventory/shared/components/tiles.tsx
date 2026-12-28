import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface Tile {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  /** Something has to be done about it. */
  alarm?: boolean;
}

/** The few numbers a page is about. */
export function Tiles({
  label,
  tiles,
  className
}: {
  label: string;
  tiles: Tile[];
  className?: string;
}) {
  return (
    <dl
      aria-label={label}
      className={cn('grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-4', className)}
    >
      {tiles.map(({ label: name, value, hint, alarm }) => (
        <div
          key={name}
          className={cn(
            'flex flex-col rounded-lg border p-3 sm:p-4',
            alarm && 'border-destructive'
          )}
        >
          <dt className='order-2 text-sm font-medium'>{name}</dt>
          <dd className='text-xl font-semibold tabular-nums sm:text-2xl'>{value}</dd>
          {hint && <dd className='text-muted-foreground order-3 text-xs'>{hint}</dd>}
        </div>
      ))}
    </dl>
  );
}
