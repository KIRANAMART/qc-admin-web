'use client';

import { ConfirmDialog } from '@/features/stores/components/confirm-dialog';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { wholeRupees } from '../../settings/lib/text';
import type { CouponBody } from '../../types';
import { offerText, perCustomerText, type Offer } from '../lib/coupon-text';
import { DAY_END, longMoment } from '../lib/ist';
import { largestDiscount } from '../lib/preview';

/** The last question before customers can use a new coupon. */
export function GoLiveDialog({
  body,
  offer,
  places,
  saving,
  onConfirm,
  onCancel
}: {
  body: CouponBody;
  offer: Offer;
  /** "all cities", "Bengaluru and Delhi" */
  places: string;
  saving: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const limits = [
    `Until ${longMoment(body.ends_at, DAY_END)}`,
    body.total_limit !== null && countOf(body.total_limit, 'order'),
    perCustomerText(body.per_customer_limit)
  ].filter(Boolean);
  return (
    <ConfirmDialog
      open
      title={`Add ${body.code} and go live now?`}
      confirmLabel='Add and go live'
      saving={saving}
      onConfirm={onConfirm}
      onCancel={onCancel}
      details={
        <ul className='flex list-disc flex-col gap-1 pl-5 text-sm'>
          <li>{offerText(offer)}</li>
          <li>{limits.join(', ')}</li>
          <li>
            {body.total_limit === null ? (
              'No upper limit for what it costs'
            ) : (
              <>
                Costs us at most{' '}
                <strong>{wholeRupees(body.total_limit * largestDiscount(offer))}</strong>
              </>
            )}
          </li>
        </ul>
      }
    >
      {body.is_listed
        ? `Customers in ${places} see it at once.`
        : `Customers in ${places} who know the code can use it at once.`}
    </ConfirmDialog>
  );
}
