import { Button } from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { readRupees } from '@/features/pricing/shared/schemas/rupees';
import { formatPaise } from '@/features/products/lib/money';
import { formatDay } from '@/features/vendor-applications/lib/dates';
import { marginDays } from '../../shared/lib/sell-until';
import {
  dateProblem,
  littleTimeLeft,
  type BatchInput,
  type CountedLine
} from '../schemas/count-goods';

/** What the date and the MRP of a batch mean, while the van is still there. */
export function BatchNotes({
  batch,
  line,
  refuseLabel,
  onRefuse
}: {
  batch: BatchInput;
  line: CountedLine;
  refuseLabel: string;
  onRefuse: () => void;
}) {
  const problem = dateProblem(batch.expiresOn, line);
  const lastDay = littleTimeLeft(batch.expiresOn, line);
  const mrp = readRupees(batch.mrp);
  const catalog = line.mrp_paise;
  return (
    <>
      {problem && problem.kind !== 'typo' && (
        <AuthBanner tone='error'>
          <div className='flex flex-col items-start gap-2'>
            <p>
              {problem.kind === 'over' ? (
                <>
                  <strong>These pieces can&apos;t go into the stock.</strong> Refuse them all, or
                  type the right date.
                </>
              ) : (
                <>
                  <strong>The last day to sell was {formatDay(problem.lastDay)}.</strong> Customers
                  must get this product at least {marginDays(line.shelf_life_days)} days before its
                  date. Refuse these pieces.
                </>
              )}
            </p>
            <Button type='button' variant='outline' onClick={onRefuse}>
              {refuseLabel}
            </Button>
          </div>
        </AuthBanner>
      )}
      {lastDay && (
        <AuthBanner tone='warning'>
          <p>
            <strong>Only until {lastDay} to sell.</strong> Less than half of the usual{' '}
            {line.shelf_life_days} days is left. Take fewer pieces, or refuse them.
          </p>
        </AuthBanner>
      )}
      {mrp !== null && catalog !== null && mrp < catalog && (
        <AuthBanner tone='warning'>
          <p>
            <strong>Lower MRP than in the catalog ({formatPaise(catalog)}).</strong> If this store
            asks more than {formatPaise(mrp)}, its price goes down to that when you finish. Nobody
            may pay more than the MRP on the pack.
          </p>
        </AuthBanner>
      )}
      {mrp !== null && catalog !== null && mrp > catalog && (
        <AuthBanner tone='info'>
          <p>
            <strong>Higher MRP than in the catalog ({formatPaise(catalog)}).</strong> The price
            stays as it is for now. The catalog team has to change the MRP first.
          </p>
        </AuthBanner>
      )}
    </>
  );
}
