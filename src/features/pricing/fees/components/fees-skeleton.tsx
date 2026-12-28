import { Skeleton } from '@kiranamart/ui-web';

/** In the shape of a fee form with its example. */
export const FeesSkeleton = () => (
  <div role='status' aria-label='Loading fees' className='flex flex-col gap-4'>
    <Skeleton className='h-9 w-72 max-w-full' />
    <div className='grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]'>
      <Skeleton className='h-80' />
      <Skeleton className='h-72' />
    </div>
  </div>
);
