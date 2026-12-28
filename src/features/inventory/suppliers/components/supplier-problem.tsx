import Link from 'next/link';
import { buttonVariants } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import PageContainer from '@/components/layout/page-container';
import { LoadError } from '@/features/staff-users/components/load-error';
import { ApiError } from '@/lib/api/api-error';
import { cn } from '@/lib/utils';
import { SUPPLIERS_PATH } from '../../shared/lib/paths';

/** The same text for "deleted" and "another city", so nothing leaks. */
export function SupplierProblem({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const back = (
    <Link href={SUPPLIERS_PATH} className={cn(buttonVariants({ variant: 'outline' }))}>
      Back to suppliers
    </Link>
  );
  return (
    <PageContainer pageTitle='Supplier'>
      {error instanceof ApiError && error.status === 404 ? (
        <EmptyPanel
          title='Supplier not found'
          text='The link is wrong, or the supplier does not deliver to your cities.'
        >
          {back}
        </EmptyPanel>
      ) : (
        <div className='flex flex-col items-start gap-3'>
          <LoadError what='this supplier' error={error} onRetry={onRetry} />
          {back}
        </div>
      )}
    </PageContainer>
  );
}
