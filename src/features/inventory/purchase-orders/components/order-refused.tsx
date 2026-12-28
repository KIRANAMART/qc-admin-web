import Link from 'next/link';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { receiptHref } from '../../shared/lib/paths';
import type { ApiError } from '@/lib/api/api-error';

/** Why a step was not possible, e.g. because the store is receiving the order now. */
export function OrderRefused({
  error,
  canOpenReceipts
}: {
  error: ApiError;
  canOpenReceipts: boolean;
}) {
  const { receipt } = error.details;
  const number =
    typeof receipt === 'object' && receipt !== null && 'number' in receipt
      ? String(receipt.number)
      : null;
  return (
    <AuthBanner tone='warning' requestId={error.status >= 500 ? error.requestId : undefined}>
      <p>
        {error.message}{' '}
        {number && canOpenReceipts && (
          <Link href={receiptHref(number)} className='font-medium underline underline-offset-4'>
            Open {number}
          </Link>
        )}
      </p>
    </AuthBanner>
  );
}
