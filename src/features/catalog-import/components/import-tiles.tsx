import { notStarted } from '../lib/import-state';
import type { ImportJob } from '../types';

/** The three numbers that matter now: before the import what will happen, after it what did. */
export function ImportTiles({ job: { status, counts } }: { job: ImportJob }) {
  const brokenOff = status === 'stopped' || status === 'failed';
  const tiles: [string, number][] = brokenOff
    ? [
        ['Saved', counts.saved],
        ['Not imported', notStarted(counts)],
        ['Left out', counts.left_out]
      ]
    : [
        ['New', counts.new],
        ['Changed', counts.changed],
        ['Left out', counts.left_out]
      ];
  return (
    <dl aria-label='Products in this file' className='grid grid-cols-3 gap-2 sm:gap-4'>
      {tiles.map(([label, value]) => (
        <div key={label} className='flex flex-col-reverse rounded-lg border p-3 sm:p-4'>
          <dt className='text-muted-foreground text-sm'>{label}</dt>
          <dd className='text-2xl font-semibold tabular-nums'>{value.toLocaleString('en-IN')}</dd>
        </div>
      ))}
    </dl>
  );
}
