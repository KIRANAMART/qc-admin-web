import { signedPaise } from '../../shared/lib/text';
import type { StockCount } from '../../types';

const n = (value: number) => value.toLocaleString('en-IN');

/** The four numbers of a finished counting. */
export function ReviewTiles({
  count: { counted, products },
  differences: of
}: {
  count: StockCount;
  differences: NonNullable<StockCount['differences']>;
}) {
  const value = of.without_value > 0 ? `${n(of.without_value)} without a value` : 'At buying cost';
  const tiles = [
    [
      'Counted',
      n(counted),
      counted < products
        ? `${n(products - counted)} not counted`
        : `${n(counted - of.products)} as expected`
    ],
    ['Differences', n(of.products), `Of ${n(counted)} counted`],
    ['Short', signedPaise(-of.missing_paise), `${n(of.missing_pieces)} pieces. ${value}`],
    ['Extra', signedPaise(of.extra_paise), `${n(of.extra_pieces)} pieces. ${value}`]
  ] as const;
  return (
    <dl aria-label='Result of the count' className='grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-4'>
      {tiles.map(([label, big, hint]) => (
        <div key={label} className='flex flex-col rounded-lg border p-3 sm:p-4'>
          <dt className='order-2 text-sm font-medium'>{label}</dt>
          <dd className='text-xl font-semibold tabular-nums sm:text-2xl'>{big}</dd>
          <dd className='text-muted-foreground order-3 text-xs'>{hint}</dd>
        </div>
      ))}
    </dl>
  );
}
