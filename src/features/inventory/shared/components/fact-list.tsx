import type { ReactNode } from 'react';

/** Label and value, one below the other. Empty values are left out. */
export function FactList({ facts }: { facts: [label: string, value: ReactNode][] }) {
  return (
    <dl className='grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm'>
      {facts
        .filter(([, value]) => value !== null && value !== undefined && value !== '')
        .map(([label, value]) => (
          <div key={label} className='contents'>
            <dt className='text-muted-foreground'>{label}</dt>
            <dd className='min-w-0 break-words'>{value}</dd>
          </div>
        ))}
    </dl>
  );
}
