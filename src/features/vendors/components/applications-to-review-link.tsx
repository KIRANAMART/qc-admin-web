'use client';

import Link from 'next/link';
import { buttonVariants } from '@kiranamart/ui-web';
import { useApplicationsToReview } from '@/features/vendor-applications/api/use-applications-to-review';
import { APPLICATIONS_PATH } from '@/features/vendor-applications/lib/paths';

/** "4 applications to review": new vendors come only from there. Hidden when none waits. */
export function ApplicationsToReviewLink() {
  const count = useApplicationsToReview().data ?? 0;
  if (count === 0) return null;
  return (
    <Link
      href={APPLICATIONS_PATH}
      data-mobile-full=''
      className={buttonVariants({ variant: 'outline', className: 'max-md:w-full' })}
    >
      {count} {count === 1 ? 'application' : 'applications'} to review
    </Link>
  );
}
