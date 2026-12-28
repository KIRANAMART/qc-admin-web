import Link from 'next/link';
import { Button, buttonVariants } from '@kiranamart/ui-web';
import { orderOf, type Selection } from '../lib/selection';

/** Buys what is ticked. The form of the purchase order asks for the supplier. */
export function OrderBar({ selected, onClear }: { selected: Selection; onClear: () => void }) {
  const order = orderOf(selected);
  return (
    <div
      role='toolbar'
      aria-label='Selected products'
      className='bg-accent sticky top-0 z-10 flex flex-wrap items-center gap-3 rounded-lg border px-3 py-2'
    >
      <strong className='flex-1 text-sm whitespace-nowrap'>
        {selected.size.toLocaleString('en-IN')} selected
      </strong>
      <Button type='button' variant='ghost' size='sm' onClick={onClear}>
        Clear
      </Button>
      {'href' in order ? (
        <Link href={order.href} className={buttonVariants({ size: 'sm' })}>
          Create purchase order
        </Link>
      ) : (
        <>
          <Button type='button' size='sm' disabled>
            Create purchase order
          </Button>
          <p role='alert' className='text-destructive w-full text-xs'>
            {order.problem}
          </p>
        </>
      )}
    </div>
  );
}
