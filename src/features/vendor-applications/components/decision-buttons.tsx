import { Button } from '@kiranamart/ui-web';
import { cn } from '@/lib/utils';
import { approveBlocker } from '../lib/application';
import type { Decision, VendorApplication } from '../types';

/** Approve, Request changes, Reject. In the page header, or at the end of the page on phones. */
export function DecisionButtons({
  application,
  locked,
  stacked,
  onDecide
}: {
  application: VendorApplication;
  /** The page is outdated: nothing works until it is reloaded. */
  locked: boolean;
  stacked: boolean;
  onDecide: (decision: Decision) => void;
}) {
  const blocker = approveBlocker(application);
  const hint = blocker && (
    <p id='approve-blocker' className='text-muted-foreground text-xs'>
      {blocker}
    </p>
  );
  const size = stacked ? 'lg' : 'default';
  return (
    <section
      aria-label='Decision'
      className={cn('flex flex-col gap-2', stacked ? 'border-t pt-4' : 'items-end')}
    >
      {stacked && hint}
      <div className={cn('flex gap-2', stacked ? 'flex-col-reverse' : 'flex-wrap justify-end')}>
        <Button
          variant='outline'
          size={size}
          className='text-destructive'
          disabled={locked}
          onClick={() => onDecide('reject')}
        >
          Reject
        </Button>
        <Button
          variant='outline'
          size={size}
          disabled={locked}
          onClick={() => onDecide('request-changes')}
        >
          Request changes
        </Button>
        <Button
          size={size}
          disabled={locked || blocker !== null}
          aria-describedby={blocker ? 'approve-blocker' : undefined}
          onClick={() => onDecide('approve')}
        >
          Approve
        </Button>
      </div>
      {!stacked && hint}
    </section>
  );
}
