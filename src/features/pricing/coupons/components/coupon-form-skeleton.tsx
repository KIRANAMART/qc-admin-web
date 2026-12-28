import PageContainer from '@/components/layout/page-container';
import { FormSkeleton } from '@/features/catalog-masters/shared/components/form-skeleton';

export const CouponFormSkeleton = ({ title }: { title: string }) => (
  <PageContainer pageTitle={title}>
    <FormSkeleton label='Loading coupon' fields={8} className='max-w-3xl sm:grid-cols-2' />
  </PageContainer>
);
