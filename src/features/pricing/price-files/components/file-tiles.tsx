import { countOf } from '@/features/catalog-masters/shared/lib/format';
import type { PriceFile } from '../../types';
import { countsOf, hasStarted } from '../lib/file-state';

/** The numbers that matter now: before saving what will happen, after it what did. */
export function FileTiles({ file }: { file: PriceFile }) {
  const counts = countsOf(file);
  const { up, down, first, unchanged, left_out_lines: left, look_again: look } = counts;
  const moves = [
    down > 0 && `${down.toLocaleString('en-IN')} down`,
    up > 0 && `${up.toLocaleString('en-IN')} up`,
    first > 0 && `${first.toLocaleString('en-IN')} new`
  ]
    .filter(Boolean)
    .join(', ');
  const rowsText = left > 0 ? countOf(left, 'row') : 'No problems';
  const tiles: [string, number, string?][] = !hasStarted(file)
    ? [
        ['Prices change', counts.change, moves],
        ['Stay the same', unchanged],
        ['Left out', counts.left_out, rowsText],
        ['Look again', look, 'Below cost or far from today']
      ]
    : [
        ['Prices changed', counts.saved, file.status === 'done' ? moves : undefined],
        ['Stayed the same', unchanged],
        ...(counts.change > 0 ? [['Not saved', counts.change] as [string, number]] : []),
        ['Left out', counts.left_out, rowsText]
      ];
  return (
    <dl aria-label='Prices in this file' className='grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-4'>
      {tiles.map(([label, value, hint]) => (
        <div key={label} className='flex flex-col rounded-lg border p-3 sm:p-4'>
          <dt className='text-muted-foreground order-2 text-sm'>{label}</dt>
          <dd className='text-2xl font-semibold tabular-nums'>{value.toLocaleString('en-IN')}</dd>
          {hint && <dd className='text-muted-foreground order-3 text-xs'>{hint}</dd>}
        </div>
      ))}
    </dl>
  );
}
