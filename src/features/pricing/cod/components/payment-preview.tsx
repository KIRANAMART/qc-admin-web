import { Icons } from '@/components/icons';
import { formatPaise } from '@/features/products/lib/money';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { cn } from '@/lib/utils';
import { wholeRupees } from '../../settings/lib/text';
import type { CodSetting } from '../../types';

const SMALL = 17_000;
const ABOVE = 15_000;

/** The payment step of a customer: below the limit, and just above it. */
export function PaymentPreview({
  place,
  enabled,
  max_order_paise: max
}: Pick<CodSetting, 'enabled' | 'max_order_paise'> & {
  /** "Delhi", "all cities" */
  place: string;
}) {
  return (
    <InfoCard title='What customers see'>
      <div className='flex flex-col gap-4'>
        <p className='text-muted-foreground text-sm'>Payment step in {place}</p>
        {enabled ? (
          <>
            <Options
              title={`To pay ${formatPaise(Math.min(SMALL, max))}`}
              cash='Pay the rider in cash'
              offered
            />
            <Options
              title={`To pay ${formatPaise(max + ABOVE)}`}
              cash={`Only up to ${wholeRupees(max)}`}
              offered={false}
            />
          </>
        ) : (
          <Options title='Every order' cash='Not available here' offered={false} />
        )}
      </div>
    </InfoCard>
  );
}

function Options({ title, cash, offered }: { title: string; cash: string; offered: boolean }) {
  return (
    <div className='flex flex-col gap-2 text-sm'>
      <span className='font-medium'>{title}</span>
      <ul aria-label={title} className='flex flex-col gap-2'>
        <Option name='Pay online' hint='UPI, card, net banking' offered />
        <Option name='Cash on delivery' hint={cash} offered={offered} />
      </ul>
    </div>
  );
}

/** A picture of a choice, not a control. */
const Option = ({ name, hint, offered }: { name: string; hint: string; offered: boolean }) => (
  <li className={cn('flex items-center gap-3 rounded-md border px-3 py-2', !offered && 'bg-muted')}>
    <Icons.circle
      className={cn('size-4 shrink-0', !offered && 'text-muted-foreground')}
      aria-hidden='true'
    />
    <span className='flex flex-col'>
      <span className='font-medium'>{name}</span>
      <span className='text-muted-foreground text-xs'>{hint}</span>
    </span>
  </li>
);
