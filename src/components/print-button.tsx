'use client';

import { Button } from '@kiranamart/ui-web';

/** Prints the page without menu and header (see "print" in globals.css). */
export const PrintButton = ({ label = 'Print' }: { label?: string }) => (
  <Button type='button' variant='outline' className='print:hidden' onClick={() => window.print()}>
    {label}
  </Button>
);
