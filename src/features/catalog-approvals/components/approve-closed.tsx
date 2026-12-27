import Link from 'next/link';
import { buttonVariants } from '@kiranamart/ui-web';
import PageContainer from '@/components/layout/page-container';
import { requestHref } from '../lib/paths';
import type { ProductRequest } from '../types';

/** The form was opened by an old link, but this request can't become a new product (any more). */
export function ApproveClosed({ request }: { request: ProductRequest }) {
  return (
    <PageContainer
      pageTitle={request.name}
      pageDescription={
        request.status === 'waiting'
          ? "Its barcode is already in the catalog, so it can't be a new product."
          : 'This request already has a decision.'
      }
    >
      <div>
        <Link href={requestHref(request.number)} className={buttonVariants()}>
          Open the request
        </Link>
      </div>
    </PageContainer>
  );
}
