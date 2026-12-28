import type { ReactNode } from 'react';

/** A value with a quiet line below it. */
export const TwoLines = ({ children, second }: { children: ReactNode; second: ReactNode }) => (
  <div className='flex flex-col items-start gap-0.5'>
    {children}
    {second && <span className='text-muted-foreground text-xs'>{second}</span>}
  </div>
);
