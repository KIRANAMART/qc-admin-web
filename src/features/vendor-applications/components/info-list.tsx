import type { ReactNode } from 'react';

/** Label and value rows of a card. */
export function InfoList({ rows }: { rows: [label: string, value: ReactNode][] }) {
  return (
    <dl className='flex flex-col gap-2'>
      {rows.map(([label, value]) => (
        <div key={label} className='grid grid-cols-[5.5rem_minmax(0,1fr)] gap-2 text-sm'>
          <dt className='text-muted-foreground'>{label}</dt>
          <dd className='break-words'>{value || '-'}</dd>
        </div>
      ))}
    </dl>
  );
}
