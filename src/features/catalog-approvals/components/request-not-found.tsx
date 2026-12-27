import Link from 'next/link';
import { buttonVariants } from '@kiranamart/ui-web';
import PageContainer from '@/components/layout/page-container';
import { cn } from '@/lib/utils';
import { APPROVALS_PATH } from '../lib/paths';

export function RequestNotFound() {
  return (
    <PageContainer
      pageTitle='Request not found'
      pageDescription='The link is wrong, or the request number does not exist.'
    >
      <div>
        <BackToRequests />
      </div>
    </PageContainer>
  );
}

export const BackToRequests = () => (
  <Link href={APPROVALS_PATH} className={cn(buttonVariants({ variant: 'outline' }))}>
    Back to requests
  </Link>
);
