'use client';

import { useRouter } from 'next/navigation';
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import { couponHref, couponUsesHref, newCouponHref } from '../../shared/lib/paths';
import type { Coupon, CouponAbilities } from '../../types';
import { cannotSwitchOn } from '../lib/coupon-text';

export function CouponRowMenu({
  coupon,
  abilities: { canCreate, canEdit, canDelete },
  onHistory,
  onSwitchOff,
  onSwitchOn,
  onDelete
}: {
  coupon: Coupon;
  abilities: Pick<CouponAbilities, 'canCreate' | 'canEdit' | 'canDelete'>;
  onHistory: () => void;
  onSwitchOff: () => void;
  onSwitchOn: () => void;
  onDelete: () => void;
}) {
  const router = useRouter();
  if (!coupon.can_change || !(canCreate || canEdit || canDelete)) return null;
  const { id, code, status, offer_locked: used } = coupon;
  const why = status === 'switched_off' ? cannotSwitchOn(coupon) : null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant='outline' size='icon' aria-label={`Actions for ${code}`} />}
      >
        <Icons.moreHorizontal className='size-4' aria-hidden='true' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-56'>
        {canEdit && (
          <DropdownMenuItem onClick={() => router.push(couponHref(id))}>Edit</DropdownMenuItem>
        )}
        {canCreate && (
          <DropdownMenuItem onClick={() => router.push(newCouponHref(id))}>
            Make a copy
          </DropdownMenuItem>
        )}
        {used && (
          <DropdownMenuItem onClick={() => router.push(couponUsesHref(id))}>
            See uses
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={onHistory}>Change history</DropdownMenuItem>
        {canEdit && status === 'switched_off' && (
          <DropdownMenuItem disabled={why !== null} onClick={onSwitchOn}>
            <span className='flex flex-col'>
              Switch on
              {why && <span className='text-xs'>{why}</span>}
            </span>
          </DropdownMenuItem>
        )}
        {/* Used up is live again when an order is cancelled; ended is over. */}
        {canEdit && status !== 'switched_off' && status !== 'ended' && (
          <DropdownMenuItem
            variant={canDelete && !used ? 'default' : 'destructive'}
            onClick={onSwitchOff}
          >
            Switch off
          </DropdownMenuItem>
        )}
        {canDelete && !used && (
          <DropdownMenuItem variant='destructive' onClick={onDelete}>
            Delete
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
