import Link from 'next/link';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { formatWhen } from '@/features/audit-log/lib/format';
import { countHref } from '../../shared/lib/paths';
import type { StockCount } from '../../types';

/** How a count ended, and which other count belongs to it. */
export function ResultBanner({ count }: { count: StockCount }) {
  const { status, decided_by_name: by, decided_at: at, decision_note: note } = count;
  const who = by ? ` by ${by}${at ? `, ${formatWhen(at)}` : ''}` : '';
  if (status === 'rejected') {
    return (
      <AuthBanner tone='error'>
        <p>
          <strong>Rejected{who}.</strong> No stock was changed. {note && `Why: ${note}`}
        </p>
      </AuthBanner>
    );
  }
  if (status === 'cancelled') {
    return (
      <AuthBanner tone='info'>
        <p>
          <strong>Cancelled{who}.</strong> The numbers were thrown away and the stock did not
          change.
        </p>
      </AuthBanner>
    );
  }
  if (status !== 'finished') return null;
  return (
    <AuthBanner tone='success'>
      <p>
        {by ? (
          <strong>Approved{who}.</strong>
        ) : (
          <strong>Finished without a review: everything was as expected.</strong>
        )}{' '}
        {count.counted_again_in && (
          <>
            Some products are counted again in <CountLink number={count.counted_again_in.number} />.
          </>
        )}
      </p>
    </AuthBanner>
  );
}

export const CountLink = ({ number }: { number: string }) => (
  <Link href={countHref(number)} className='font-medium underline underline-offset-4'>
    {number}
  </Link>
);
