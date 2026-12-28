import { formatPaise } from '@/features/products/lib/money';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { formatDate } from '@/features/vendor-applications/lib/dates';
import type { SupplierDetail } from '../../types';

type Bought = SupplierDetail['last_products'][number];

function change({ price_paise: now, price_before_paise: before }: Bought) {
  if (before === null || before === 0) return null;
  if (now === before) return 'Same price';
  const percent = Math.round((Math.abs(now - before) * 100) / before);
  return `${now > before ? 'Up' : 'Down'} ${percent === 0 ? 'less than 1' : percent}%`;
}

/** Prices are for one piece, without GST, as on the invoices of the supplier. */
export function LastBought({ products }: { products: Bought[] }) {
  return (
    <InfoCard title='Last bought here'>
      {products.length === 0 ? (
        <p className='text-muted-foreground text-sm'>Nothing yet.</p>
      ) : (
        <div className='flex flex-col gap-3 text-sm'>
          <ul className='flex flex-col divide-y'>
            {products.map((one) => (
              <li key={one.pack_size_id} className='flex justify-between gap-3 py-2 first:pt-0'>
                <span className='flex min-w-0 flex-col'>
                  <span className='font-medium break-words'>{one.product}</span>
                  <span className='text-muted-foreground text-xs'>{formatDate(one.bought_on)}</span>
                </span>
                <span className='flex shrink-0 flex-col text-right tabular-nums'>
                  {formatPaise(one.price_paise)}
                  <span className='text-muted-foreground text-xs'>{change(one)}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className='text-muted-foreground text-xs'>Price for one piece, without GST</p>
        </div>
      )}
    </InfoCard>
  );
}
