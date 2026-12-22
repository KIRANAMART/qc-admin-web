import { Skeleton } from '@kiranamart/ui-web';

/** While the content of a tab loads. */
export function TabSkeleton({ label }: { label: string }) {
  return (
    <div role='status' aria-label={label} className='flex flex-col gap-3'>
      <Skeleton className='h-4 w-64 max-w-full' />
      <Skeleton className='h-14' />
      <Skeleton className='h-14' />
      <Skeleton className='h-14' />
    </div>
  );
}
