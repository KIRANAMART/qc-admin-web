import Link from 'next/link';
import { useId } from 'react';
import { Button, buttonVariants } from '@kiranamart/ui-web';
import { cn } from '@/lib/utils';
import { approveHref } from '../lib/paths';
import type { ProductRequest } from '../types';

/** Reject, add to an existing product, approve as new. The most likely one stands out. */
export function DecisionButtons({
  request,
  canMerge,
  locked,
  stacked,
  onReject,
  onMerge
}: {
  request: ProductRequest;
  /** There is a product to add the vendor to. */
  canMerge: boolean;
  /** The page is out of date. */
  locked: boolean;
  /** One below the other, the main one first (phones). */
  stacked: boolean;
  onReject: () => void;
  onMerge: () => void;
}) {
  const hintId = useId();
  const taken = request.match === 'same_barcode';
  const className = stacked ? 'w-full' : undefined;
  const reject = (
    <Button
      key='reject'
      type='button'
      variant='outline'
      disabled={locked}
      className={cn('text-destructive', className)}
      onClick={onReject}
    >
      Reject
    </Button>
  );
  const merge = canMerge && (
    <Button
      key='merge'
      type='button'
      variant={taken ? 'default' : 'outline'}
      disabled={locked}
      className={className}
      onClick={onMerge}
    >
      Add to existing product
    </Button>
  );
  const look = taken || canMerge ? 'outline' : 'default';
  const approve =
    taken || locked ? (
      <Button
        key='approve'
        type='button'
        variant={look}
        disabled
        aria-describedby={taken ? hintId : undefined}
        className={className}
      >
        Approve as new
      </Button>
    ) : (
      <Link
        key='approve'
        href={approveHref(request.number)}
        className={cn(buttonVariants({ variant: look }), className)}
      >
        Approve as new
      </Link>
    );
  // The main one is last in a row and first in a column.
  const buttons = taken ? [reject, approve, merge] : [reject, merge, approve];
  return (
    <div className={cn('flex gap-2', stacked ? 'flex-col' : 'flex-col items-end')}>
      <div className={cn('flex gap-2', stacked ? 'flex-col' : 'flex-wrap justify-end')}>
        {stacked ? buttons.toReversed() : buttons}
      </div>
      {taken && (
        <p id={hintId} className='text-muted-foreground text-xs'>
          The barcode is already used, so it can&apos;t be a new product
        </p>
      )}
    </div>
  );
}
