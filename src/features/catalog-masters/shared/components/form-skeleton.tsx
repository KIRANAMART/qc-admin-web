import { Skeleton } from '@kiranamart/ui-web';
import { cn } from '@/lib/utils';

/** Grey fields while a form loads. */
export function FormSkeleton({
  label,
  fields = 6,
  className
}: {
  label: string;
  fields?: number;
  className?: string;
}) {
  return (
    <div role='status' aria-label={label} className={cn('grid gap-x-8 gap-y-6', className)}>
      {Array.from({ length: fields }, (_, i) => (
        <div key={i} className='flex flex-col gap-2'>
          <Skeleton className='h-3 w-24' />
          <Skeleton className='h-9' />
        </div>
      ))}
    </div>
  );
}
