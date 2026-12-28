import Link from 'next/link';
import { buttonVariants } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import PageContainer from '@/components/layout/page-container';
import { ApiError } from '@/lib/api/api-error';
import { LoadError } from '@/features/staff-users/components/load-error';
import { cn } from '@/lib/utils';
import { couponsHref } from '../../shared/lib/paths';

const isNotFound = (error: unknown) => error instanceof ApiError && error.status === 404;

/** The same text for "deleted" and "another city", so nothing leaks. */
export function CouponProblem({
  title,
  error,
  onRetry
}: {
  title: string;
  error: unknown;
  onRetry: () => void;
}) {
  const back = (
    <Link href={couponsHref()} className={cn(buttonVariants({ variant: 'outline' }))}>
      Back to coupons
    </Link>
  );
  return (
    <PageContainer pageTitle={title}>
      {isNotFound(error) ? (
        <EmptyPanel
          title='Coupon not found'
          text='It was deleted, or it belongs to a city you don’t look after.'
        >
          {back}
        </EmptyPanel>
      ) : (
        <div className='flex flex-col items-start gap-3'>
          <LoadError what='this coupon' error={error} onRetry={onRetry} />
          {back}
        </div>
      )}
    </PageContainer>
  );
}
