import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

/** "18 of 42 counted", and if everything typed is safe. */
export function CountProgress({
  counted,
  products,
  state
}: {
  counted: number;
  products: number;
  state: { text: string; ok: boolean };
}) {
  return (
    <div className='flex flex-col gap-1.5'>
      <div className='flex justify-between gap-3 text-sm'>
        <span>
          <strong className='tabular-nums'>
            {counted.toLocaleString('en-IN')} of {products.toLocaleString('en-IN')}
          </strong>{' '}
          counted
        </span>
        <span role='status' className={cn(state.ok ? 'text-success' : 'text-destructive')}>
          {state.text}
        </span>
      </div>
      <Progress
        value={products === 0 ? 0 : Math.round((counted / products) * 100)}
        aria-label='Counted'
      />
    </div>
  );
}
