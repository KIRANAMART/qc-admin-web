import type { ReactNode } from 'react';

/** Dashed box for "nothing here yet" and "nothing matches", with an optional button. */
export function EmptyPanel({
  title,
  text,
  children
}: {
  title: string;
  text: string;
  children?: ReactNode;
}) {
  return (
    <div className='flex flex-col items-center gap-3 rounded-lg border border-dashed p-10 text-center'>
      <h2 className='text-lg font-semibold'>{title}</h2>
      <p className='text-muted-foreground max-w-md text-sm'>{text}</p>
      {children}
    </div>
  );
}
