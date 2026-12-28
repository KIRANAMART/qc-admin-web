'use client';

import { useState } from 'react';
import { MasterPanel } from '@/features/catalog-masters/shared/components/master-panel';
import { SettingHistory } from '../../settings/components/setting-history';
import { formatMoment } from '../../settings/lib/text';
import { useCoupon } from '../api/use-coupon';
import { useCouponHistory } from '../api/use-coupon-history';
import { changeDetails, changeTitle } from '../lib/change-text';
import { offerText } from '../lib/coupon-text';
import { isAhead } from '../lib/ist';

export function CouponHistoryPanel({
  couponId,
  onClose
}: {
  /** Null while it is closed. */
  couponId: string | null;
  onClose: () => void;
}) {
  return (
    <MasterPanel
      open={couponId !== null}
      title='Change history'
      description='Every change of this coupon, newest first.'
      onClose={onClose}
    >
      {couponId && <CouponHistory key={couponId} id={couponId} onClose={onClose} />}
    </MasterPanel>
  );
}

function CouponHistory({ id, onClose }: { id: string; onClose: () => void }) {
  const [cursor, setCursor] = useState<string>();
  const { data: coupon } = useCoupon(id);
  const history = useCouponHistory(id, cursor);
  return (
    <SettingHistory
      history={history}
      filter={
        coupon && (
          <p className='text-sm'>
            <strong>{coupon.code}</strong>, {offerText(coupon)}
            <span className='text-muted-foreground block'>
              {isAhead(coupon.starts_at) ? 'Goes live' : 'Started'} by itself on{' '}
              {formatMoment(coupon.starts_at)}
            </span>
          </p>
        )
      }
      titleOf={changeTitle}
      whereOf={() => null}
      detailsOf={changeDetails}
      onMove={setCursor}
      onClose={onClose}
    />
  );
}
