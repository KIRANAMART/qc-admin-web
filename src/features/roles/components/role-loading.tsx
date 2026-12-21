import { Skeleton } from '@kiranamart/ui-web';

/** Skeleton while the role and the permission catalog load (IAM-W3.2 Loading). */
export function RoleLoading() {
  return (
    <div role='status' aria-label='Loading role' className='flex flex-col gap-4'>
      <Skeleton className='h-7 w-56' />
      <div className='grid gap-4 md:grid-cols-3'>
        <Skeleton className='h-10' />
        <Skeleton className='h-10' />
        <Skeleton className='h-10' />
      </div>
      {Array.from({ length: 8 }, (_, i) => (
        <Skeleton key={i} className='h-6' />
      ))}
    </div>
  );
}
