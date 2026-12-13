'use client';

import { Toaster as KmToaster } from '@kiranamart/ui-web';
import { useTheme } from 'next-themes';

/** The design-system Toaster, following the light/dark mode chosen with next-themes. */
export function Toaster() {
  const { theme = 'system' } = useTheme();
  return <KmToaster theme={theme as 'light' | 'dark' | 'system'} />;
}
