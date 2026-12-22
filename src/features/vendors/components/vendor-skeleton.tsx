import { Skeleton } from '@kiranamart/ui-web';

/** While the vendor loads. No buttons until there is real data. */
export function VendorSkeleton() {
  return (
    <div role='status' aria-label='Loading vendor' className='flex flex-col gap-4'>
      <Skeleton className='h-6 w-20' />
      <Skeleton className='h-9 w-full max-w-md' />
      <div className='grid gap-4 lg:grid-cols-2'>
        <Skeleton className='h-64' />
        <Skeleton className='h-64' />
        <Skeleton className='h-40' />
        <Skeleton className='h-40' />
      </div>
    </div>
  );
}
