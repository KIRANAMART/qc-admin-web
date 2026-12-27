import type { ReactNode } from 'react';

/** One part of the long form, with its heading. */
export function FormSection({
  title,
  text,
  children
}: {
  title: string;
  text?: string;
  children: ReactNode;
}) {
  return (
    <section aria-label={title} className='flex min-w-0 flex-col gap-4 border-t pt-5'>
      <div className='flex flex-col gap-1'>
        <h2 className='text-base font-semibold'>{title}</h2>
        {text && <p className='text-muted-foreground text-sm'>{text}</p>}
      </div>
      {children}
    </section>
  );
}
