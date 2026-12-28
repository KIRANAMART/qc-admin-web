import Link from 'next/link';
import type { ReactNode } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@kiranamart/ui-web';
import {
  SkeletonCards,
  SkeletonRows
} from '@/features/catalog-masters/shared/components/list-skeletons';
import { couponHref } from '../../shared/lib/paths';
import type { Coupon } from '../../types';
import { offerText, usedText, validText, whereText } from '../lib/coupon-text';
import { CouponStatusBadge } from './coupon-status-badge';
import { UsedBar } from './used-bar';

interface Props {
  coupons: Coupon[];
  loading: boolean;
  /** Null for a coupon that this person can only look at. */
  menu: (coupon: Coupon) => ReactNode;
}

/** PRC-W3.1 one line for each coupon; the same as cards on a phone. */
export function CouponsTable(props: Props) {
  return (
    <>
      <div className='hidden overflow-hidden rounded-lg border md:block'>
        <Rows {...props} />
      </div>
      <div className='md:hidden'>
        <Cards {...props} />
      </div>
    </>
  );
}

const CodeLink = ({ coupon: { id, code } }: { coupon: Coupon }) => (
  <Link href={couponHref(id)} className='text-primary font-semibold break-all hover:underline'>
    {code}
  </Link>
);

const Rows = ({ coupons, loading, menu }: Props) => (
  <Table aria-label='Coupons' aria-busy={loading || undefined}>
    <TableHeader className='bg-muted'>
      <TableRow>
        <TableHead>Coupon</TableHead>
        <TableHead>Status</TableHead>
        <TableHead>Valid</TableHead>
        <TableHead>Where</TableHead>
        <TableHead>Used</TableHead>
        <TableHead>
          <span className='sr-only'>Actions</span>
        </TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {loading ? (
        <SkeletonRows columns={6} rows={6} />
      ) : (
        coupons.map((coupon) => (
          <TableRow key={coupon.id}>
            <TableCell className='whitespace-normal'>
              <CodeLink coupon={coupon} />
              <span className='text-muted-foreground block text-xs'>{offerText(coupon)}</span>
            </TableCell>
            <TableCell>
              <CouponStatusBadge status={coupon.status} />
              {!coupon.is_listed && (
                <span className='text-muted-foreground mt-1 block text-xs'>By code only</span>
              )}
            </TableCell>
            <TableCell className='whitespace-normal'>{validText(coupon)}</TableCell>
            <TableCell className='whitespace-normal'>{whereText(coupon)}</TableCell>
            <TableCell>
              <UsedBar coupon={coupon} />
            </TableCell>
            <TableCell className='text-right'>{menu(coupon)}</TableCell>
          </TableRow>
        ))
      )}
    </TableBody>
  </Table>
);

function Cards({ coupons, loading, menu }: Props) {
  if (loading) return <SkeletonCards label='Loading coupons' />;
  return (
    <ul aria-label='Coupons' className='flex flex-col gap-2'>
      {coupons.map((coupon) => (
        <li key={coupon.id} className='flex items-start gap-2 rounded-lg border p-3 text-sm'>
          <div className='flex min-w-0 flex-1 flex-col gap-1'>
            <span className='flex flex-wrap items-center gap-2 text-base'>
              <CodeLink coupon={coupon} />
              <CouponStatusBadge status={coupon.status} />
            </span>
            <span>{offerText(coupon)}</span>
            <span className='text-muted-foreground text-xs'>
              {validText(coupon)} · {whereText(coupon)}
            </span>
            <span className='text-muted-foreground text-xs'>
              Used {usedText(coupon)}
              {!coupon.is_listed && ' · By code only'}
            </span>
          </div>
          {menu(coupon)}
        </li>
      ))}
    </ul>
  );
}
