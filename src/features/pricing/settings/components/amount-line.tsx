import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** One line of an example: what it is, and the amount. Goes inside a <dl>. */
export function AmountLine({
  label,
  strong = false,
  children
}: {
  label: string;
  /** The last line, with the sum. */
  strong?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={cn('flex justify-between gap-3 text-sm', strong && 'border-t pt-2 font-semibold')}
    >
      <dt>{label}</dt>
      <dd className='text-right tabular-nums'>{children}</dd>
    </div>
  );
}
