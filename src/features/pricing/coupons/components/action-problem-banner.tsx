import { AuthBanner } from '@/features/auth/components/auth-banner';
import { ApiError } from '@/lib/api/api-error';
import type { Coupon } from '../../types';

export type CouponAction = 'switch_off' | 'switch_on' | 'delete';

export interface ActionProblem {
  action: CouponAction;
  coupon: Coupon;
  error: unknown;
}

const NOT_DONE: Record<CouponAction, { state: (coupon: Coupon) => string; what: string }> = {
  switch_off: {
    state: ({ status }) => (status === 'live' ? 'is still live' : 'was not switched off'),
    what: 'Switching off did not work. Try again.'
  },
  switch_on: { state: () => 'is still off', what: 'Switching on did not work. Try again.' },
  delete: { state: () => 'was not deleted', what: 'Try again.' }
};

/** Above the list after a switch or a delete that did not work. */
export function ActionProblemBanner({ action, coupon, error }: ActionProblem) {
  const { state, what } = NOT_DONE[action];
  const api = error instanceof ApiError ? error : null;
  // The answers of the API say what to do; a dead server has nothing useful to say.
  const refused = api !== null && !api.isRetryable;
  return (
    <AuthBanner
      tone={refused ? 'warning' : 'error'}
      requestId={refused ? undefined : api?.requestId}
    >
      <strong>
        {coupon.code} {state(coupon)}.
      </strong>{' '}
      {!refused
        ? what
        : api.code === 'COUPON_HAS_USES'
          ? 'A customer used it a moment ago. You can switch it off.'
          : api.message}
    </AuthBanner>
  );
}
