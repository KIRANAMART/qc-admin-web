import { Button } from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { ApiError } from '@/lib/api/api-error';

/** Network / 5xx banner with the request id and Retry (IAM-W2 error state). */
export function LoadError({
  what,
  error,
  onRetry
}: {
  what: string;
  error: unknown;
  onRetry: () => void;
}) {
  const requestId = error instanceof ApiError ? error.requestId : undefined;
  return (
    <div className='flex flex-col gap-3'>
      <AuthBanner tone='error' requestId={requestId}>
        Couldn&apos;t load {what}.
      </AuthBanner>
      <div>
        <Button variant='outline' onClick={onRetry}>
          Retry
        </Button>
      </div>
    </div>
  );
}
