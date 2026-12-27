'use client';

import { Button } from '@kiranamart/ui-web';
import { LoadError } from '@/features/staff-users/components/load-error';
import { ApiError } from '@/lib/api/api-error';

/** Inside a panel, when its record can't be shown: a wrong or old link, or a failed load. */
export function PanelProblem({
  what,
  error,
  onRetry,
  onClose
}: {
  /** attribute, tax class */
  what: string;
  /** Null: the list doesn't have it. */
  error: Error | null;
  onRetry: () => void;
  onClose: () => void;
}) {
  const missing = error === null || (error instanceof ApiError && error.status === 404);
  return (
    <div className='flex flex-col items-start gap-4'>
      {missing ? (
        <p className='text-sm'>
          <strong className='block'>This {what} was not found.</strong>
          The link may be wrong, or someone deleted it.
        </p>
      ) : (
        <LoadError what={`this ${what}`} error={error} onRetry={onRetry} />
      )}
      <Button type='button' variant='outline' onClick={onClose}>
        Close
      </Button>
    </div>
  );
}
