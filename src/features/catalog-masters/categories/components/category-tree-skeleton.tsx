import { Skeleton } from '@kiranamart/ui-web';

const WIDTHS = ['w-36', 'w-44', 'w-32', 'w-40', 'w-28', 'w-36', 'w-32', 'w-24'];

export function CategoryTreeSkeleton() {
  return (
    <div role='status' aria-label='Loading categories' className='rounded-lg border'>
      {WIDTHS.map((width, i) => (
        <div key={i} className='flex h-12 items-center gap-3 border-b px-3 last:border-0 md:h-11'>
          <Skeleton className='size-4' />
          <Skeleton className={`h-3 ${width}`} />
        </div>
      ))}
    </div>
  );
}
