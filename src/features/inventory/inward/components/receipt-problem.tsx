import Link from 'next/link';
import { buttonVariants } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import PageContainer from '@/components/layout/page-container';
import { LoadError } from '@/features/staff-users/components/load-error';
import { ApiError } from '@/lib/api/api-error';
import { cn } from '@/lib/utils';
import { INWARD_PATH } from '../../shared/lib/paths';

/** The same text for a wrong number and a delivery of another city, so nothing leaks. */
export function ReceiptProblem({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const back = (
    <Link href={INWARD_PATH} className={cn(buttonVariants({ variant: 'outline' }))}>
      Back to goods inward
    </Link>
  );
  return (
    <PageContainer pageTitle='Goods inward'>
      {error instanceof ApiError && error.status === 404 ? (
        <EmptyPanel
          title='Delivery not found'
          text='The link is wrong, or it belongs to another store.'
        >
          {back}
        </EmptyPanel>
      ) : (
        <div className='flex flex-col items-start gap-3'>
          <LoadError what='this delivery' error={error} onRetry={onRetry} />
          {back}
        </div>
      )}
    </PageContainer>
  );
}
