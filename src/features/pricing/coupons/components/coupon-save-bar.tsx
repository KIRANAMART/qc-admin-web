'use client';

import { useSelector } from '@tanstack/react-form';
import { Button } from '@kiranamart/ui-web';
import type { Coupon } from '../../types';
import { useCouponForm } from '../hooks/use-coupon-form';
import { toIso } from '../lib/ist';
import {
  changedCount,
  couponSchema,
  couponToInput,
  readCount,
  type CouponInput
} from '../schemas/coupon';

export function CouponSaveBar({
  saved,
  isCopy,
  saving,
  outdated,
  onCancel
}: {
  saved?: Coupon;
  isCopy: boolean;
  saving: boolean;
  outdated: boolean;
  onCancel: () => void;
}) {
  const form = useCouponForm();
  const input = useSelector(form.store, (state) => state.values);
  const wrong = useSelector(form.store, (state) => state.submissionAttempts > 0 && !state.isValid);
  const changes = saved ? changedCount(input, couponToInput(saved)) : 1;
  return (
    <div className='bg-background sticky bottom-0 z-10 flex flex-col gap-3 border-t py-4 md:flex-row md:items-center'>
      <p role='status' className='flex-1 text-sm'>
        {text()}
      </p>
      <div className='flex gap-3 max-md:flex-row-reverse max-md:justify-end'>
        <Button type='button' variant='outline' disabled={saving} onClick={onCancel}>
          Cancel
        </Button>
        <Button
          type='submit'
          loading={saving}
          disabled={saving || outdated || wrong || changes === 0}
        >
          {saving ? 'Saving…' : saved ? 'Save changes' : 'Add coupon'}
        </Button>
      </div>
    </div>
  );

  function text() {
    if (outdated) return 'Load the new values first.';
    if (saving) return 'Saving the coupon…';
    if (wrong) return <strong>Some fields need a correction.</strong>;
    if (saved) {
      if (changes === 0) return 'No changes yet.';
      if (goesLiveAgain(saved, input)) {
        return <strong>{saved.code} goes live again when you save.</strong>;
      }
      return (
        <>
          <strong>You changed {changes === 1 ? '1 field' : `${changes} fields`}.</strong> It counts
          at once.
        </>
      );
    }
    if (couponSchema().safeParse(input).success) {
      return (
        <>
          <strong>Ready.</strong> Not saved yet.
        </>
      );
    }
    return isCopy
      ? 'Give the copy its own code and dates.'
      : 'Fill in the fields, then add the coupon.';
  }
}

/** Used up or ended now, but not any more with these values. */
function goesLiveAgain({ status, used_count: used }: Coupon, input: CouponInput): boolean {
  if (status !== 'used_up' && status !== 'ended') return false;
  const [end, limit] = [toIso(input.ends), readCount(input.totalLimit)];
  return end !== null && Date.parse(end) > Date.now() && (limit === null || limit > used);
}
