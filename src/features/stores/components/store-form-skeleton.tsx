import { Skeleton } from '@kiranamart/ui-web';

/** Shown until the store (edit) or the cities (create) are loaded. */
export function StoreFormSkeleton({ label }: { label: string }) {
  return (
    <div role='status' aria-label={label} className='grid max-w-5xl gap-x-8 gap-y-6 md:grid-cols-2'>
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className='flex flex-col gap-2'>
          <Skeleton className='h-3 w-24' />
          <Skeleton className='h-9' />
        </div>
      ))}
    </div>
  );
}
