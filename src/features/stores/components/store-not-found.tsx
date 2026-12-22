import Link from 'next/link';
import { buttonVariants } from '@kiranamart/ui-web';
import PageContainer from '@/components/layout/page-container';
import { ApiError } from '@/lib/api/api-error';
import { STORES_PATH } from '../lib/paths';

export const isNotFound = (error: unknown) => error instanceof ApiError && error.status === 404;

/** Same text for "doesn't exist" and "outside your stores", so nothing leaks. */
export function StoreNotFound() {
  return (
    <PageContainer
      pageTitle='Store not found'
      pageDescription='This link may be wrong, or the store is outside your access.'
    >
      <div>
        <BackToStores />
      </div>
    </PageContainer>
  );
}

export function BackToStores() {
  return (
    <Link href={STORES_PATH} className={buttonVariants({ variant: 'outline' })}>
      Back to dark stores
    </Link>
  );
}
