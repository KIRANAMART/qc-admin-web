import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';
import type { DragOrder } from '../hooks/use-drag-order';

/** The six dots: drag with a mouse or finger, or press the arrow keys. */
export function DragHandle({
  name,
  order,
  index,
  busy = false,
  className
}: {
  name: string;
  order: DragOrder;
  index: number;
  /** An earlier change is still being saved. Not `disabled`, that would drop the focus. */
  busy?: boolean;
  className?: string;
}) {
  return (
    <button
      type='button'
      data-drag-handle=''
      aria-label={`Move ${name}`}
      title='Drag, or use the arrow keys'
      aria-disabled={busy || undefined}
      className={cn(
        'text-muted-foreground focus-visible:ring-ring/50 flex size-7 shrink-0 cursor-grab touch-none items-center justify-center rounded-md outline-none focus-visible:ring-3 active:cursor-grabbing aria-disabled:cursor-progress',
        className
      )}
      {...order.handleProps(index)}
    >
      <Icons.gripVertical className='size-4' aria-hidden='true' />
    </button>
  );
}

/** The line that shows where a dragged item lands. Its parent must be `relative`. */
export function DropLine({
  at,
  upright = false
}: {
  at: 'before' | 'after' | null;
  /** Between tiles in a row. */
  upright?: boolean;
}) {
  if (!at) return null;
  return (
    <span
      aria-hidden='true'
      data-testid='drop-line'
      className={cn(
        'bg-primary pointer-events-none absolute z-10 rounded-full',
        upright ? 'inset-y-0 w-1' : 'inset-x-0 h-1',
        upright
          ? at === 'before'
            ? '-left-2'
            : '-right-2'
          : at === 'before'
            ? '-top-0.5'
            : '-bottom-0.5'
      )}
    />
  );
}
