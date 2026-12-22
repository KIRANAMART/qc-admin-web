import type { ReactNode } from 'react';

export function FormSection({
  title,
  hint,
  children
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <section className='flex flex-col gap-4'>
      <div>
        <h2 className='font-semibold'>{title}</h2>
        {hint && <p className='text-muted-foreground text-sm'>{hint}</p>}
      </div>
      {children}
    </section>
  );
}
