import Link from 'next/link';
import { buttonVariants } from '@kiranamart/ui-web';
import { CATEGORIES_PATH } from '../lib/paths';

export function BackToCategories() {
  return (
    <Link href={CATEGORIES_PATH} className={buttonVariants({ variant: 'outline' })}>
      Back to categories
    </Link>
  );
}
