import type { piecesOf } from '../schemas/count-goods';

/** Where the pieces go. Shown before they are saved. */
export function PiecesSummary({
  pieces: { came, refused, kept },
  expected
}: {
  pieces: NonNullable<ReturnType<typeof piecesOf>>;
  expected: number;
}) {
  const rows = [
    { label: 'Into the stock', value: kept, always: true },
    { label: 'Refused', value: refused },
    { label: 'Missing', value: Math.max(0, expected - came) },
    { label: 'More than ordered', value: Math.max(0, kept - expected) }
  ].filter(({ value, always }) => always || value > 0);
  return (
    <dl
      aria-label='What happens with the pieces'
      className='bg-muted/50 grid grid-cols-2 gap-y-1.5 rounded-lg border p-3 text-sm tabular-nums'
    >
      {rows.map(({ label, value, always }) => (
        <div key={label} className='contents'>
          <dt>{label}</dt>
          <dd className={always ? 'text-right font-semibold' : 'text-right'}>
            {value.toLocaleString('en-IN')}
          </dd>
        </div>
      ))}
    </dl>
  );
}
