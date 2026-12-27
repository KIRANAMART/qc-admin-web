import Link from 'next/link';
import { buttonVariants } from '@kiranamart/ui-web';
import PageContainer from '@/components/layout/page-container';
import { PRODUCTS_PATH } from '../lib/paths';

export function ProductNotFound() {
  return (
    <PageContainer
      pageTitle='Product not found'
      pageDescription='It may have been deleted, or the link is wrong.'
    >
      <div>
        <BackToProducts />
      </div>
    </PageContainer>
  );
}

export const BackToProducts = () => (
  <Link href={PRODUCTS_PATH} className={buttonVariants({ variant: 'outline' })}>
    Back to products
  </Link>
);
