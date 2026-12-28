import Link from 'next/link';
import { buttonVariants } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import PageContainer from '@/components/layout/page-container';
import { LoadError } from '@/features/staff-users/components/load-error';
import { ApiError } from '@/lib/api/api-error';
import { cn } from '@/lib/utils';
import { PURCHASE_ORDERS_PATH } from '../../shared/lib/paths';

/** The same text for a wrong number and an order of another city, so nothing leaks. */
export function OrderProblem({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const back = (
    <Link href={PURCHASE_ORDERS_PATH} className={cn(buttonVariants({ variant: 'outline' }))}>
      Back to purchase orders
    </Link>
  );
  return (
    <PageContainer pageTitle='Purchase order'>
      {error instanceof ApiError && error.status === 404 ? (
        <EmptyPanel
          title='Order not found'
          text='The link is wrong, the draft was deleted, or it belongs to another store.'
        >
          {back}
        </EmptyPanel>
      ) : (
        <div className='flex flex-col items-start gap-3'>
          <LoadError what='this order' error={error} onRetry={onRetry} />
          {back}
        </div>
      )}
    </PageContainer>
  );
}
