import Link from 'next/link';
import type { ReactNode } from 'react';

/** A link inside text; plain text for people who may not open that page. */
export const TextLink = ({
  href,
  allowed = true,
  children
}: {
  href: string;
  allowed?: boolean;
  children: ReactNode;
}) =>
  allowed ? (
    <Link href={href} className='text-primary underline underline-offset-4'>
      {children}
    </Link>
  ) : (
    children
  );
