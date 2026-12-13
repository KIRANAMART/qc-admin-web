'use client';

import { usePathname } from 'next/navigation';
import { useMemo } from 'react';
import { breadcrumbsFor } from '@/lib/rbac/access';

/** Breadcrumbs from the module registry (KAN-57), e.g. Orders > All Orders. */
export function useBreadcrumbs() {
  const pathname = usePathname();
  return useMemo(() => breadcrumbsFor(pathname), [pathname]);
}
