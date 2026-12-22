import Link from 'next/link';
import { buttonVariants } from '@kiranamart/ui-web';
import { APPLICATIONS_PATH } from '../lib/paths';

export function BackToApplications() {
  return (
    <Link href={APPLICATIONS_PATH} className={buttonVariants({ variant: 'outline' })}>
      Back to applications
    </Link>
  );
}
