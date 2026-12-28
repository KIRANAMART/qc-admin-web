import { Skeleton } from '@kiranamart/ui-web';
import { formatPaise } from '@/features/products/lib/money';
import type { RuleBody } from '../../types';
import { useRuleExamples } from '../api/use-rule-examples';

/** "How it looks": real products whose price changes. A help only, so no error of its own. */
export function RuleExamples({ body, ruleId }: { body: RuleBody | null; ruleId?: string }) {
  const { data, isFetching, isError } = useRuleExamples(body, ruleId);
  if (body === null) {
    return <Box>Pick what the rule is for and a percentage to see example prices.</Box>;
  }
  if (isError) return null;
  if (!data) return <Skeleton role='status' aria-label='Working out examples' className='h-28' />;
  if (data.examples.length === 0) return <Box>No price would change with this rule now.</Box>;
  return (
    <section
      aria-label='Example prices'
      aria-busy={isFetching || undefined}
      className='bg-muted flex flex-col gap-2 rounded-lg border px-3 py-2.5 text-sm'
    >
      <strong>How it looks</strong>
      <ul className='flex flex-col divide-y'>
        {data.examples.map((one) => (
          <li
            key={`${one.product} ${one.store}`}
            className='flex items-start justify-between gap-3 py-2 last:pb-0'
          >
            <span className='flex min-w-0 flex-col'>
              <span className='break-words'>{one.product}</span>
              <span className='text-muted-foreground text-xs'>
                {one.store}, MRP {formatPaise(one.mrp_paise)}
              </span>
            </span>
            <span className='flex shrink-0 flex-col items-end'>
              <strong>{formatPaise(one.new_price_paise)}</strong>
              <span className='text-muted-foreground text-xs'>
                {one.old_price_paise === null
                  ? 'First price'
                  : `Now ${formatPaise(one.old_price_paise)}`}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const Box = ({ children }: { children: string }) => (
  <p className='bg-muted text-muted-foreground rounded-lg border px-3 py-2.5 text-sm'>{children}</p>
);
