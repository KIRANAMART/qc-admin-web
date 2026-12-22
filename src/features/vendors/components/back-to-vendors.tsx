import Link from 'next/link';
import { buttonVariants } from '@kiranamart/ui-web';
import { VENDORS_PATH } from '../lib/paths';

export function BackToVendors() {
  return (
    <Link href={VENDORS_PATH} className={buttonVariants({ variant: 'outline' })}>
      Back to vendors
    </Link>
  );
}
