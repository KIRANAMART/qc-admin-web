import { Skeleton } from '@kiranamart/ui-web';

/** While the application loads. No decision buttons until there is real data. */
export function ReviewSkeleton() {
  return (
    <div
      role='status'
      aria-label='Loading application'
      className='grid gap-4 lg:grid-cols-[20rem_minmax(0,1fr)]'
    >
      <div className='flex flex-col gap-4'>
        <Skeleton className='h-72' />
        <Skeleton className='h-72' />
      </div>
      <Skeleton className='h-[36rem]' />
    </div>
  );
}
