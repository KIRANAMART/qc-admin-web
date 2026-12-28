import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@kiranamart/ui-web';
import {
  SkeletonCards,
  SkeletonRows
} from '@/features/catalog-masters/shared/components/list-skeletons';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { wholeRupees } from '../../settings/lib/text';
import type { CouponUsage } from '../../types';
import { offerText } from '../lib/coupon-text';

interface Props {
  rows: CouponUsage[];
  loading: boolean;
  /** Shows the orders behind one coupon, with the same filters. */
  onOpen: (couponId: string) => void;
}

/** PRC-W3.3 every coupon used in these days, the most expensive first. */
export function UsageTable(props: Props) {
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

const average = ({ usage }: CouponUsage) =>
  usage.average_item_total_paise === null ? '-' : wholeRupees(usage.average_item_total_paise);
const number = (n: number) => n.toLocaleString('en-IN');

const CodeButton = ({ row: { coupon }, onOpen }: { row: CouponUsage } & Pick<Props, 'onOpen'>) => (
  <button
    type='button'
    className='text-primary font-semibold break-all hover:underline'
    onClick={() => onOpen(coupon.id)}
  >
    {coupon.code}
  </button>
);

const Rows = ({ rows, loading, onOpen }: Props) => (
  <Table aria-label='Usage of each coupon' aria-busy={loading || undefined}>
    <TableHeader className='bg-muted'>
      <TableRow>
        <TableHead>Coupon</TableHead>
        <TableHead className='text-right'>Orders</TableHead>
        <TableHead className='text-right' aria-sort='descending'>
          Discount given <span aria-hidden='true'>↓</span>
        </TableHead>
        <TableHead className='text-right'>Item total</TableHead>
        <TableHead className='text-right'>Average order</TableHead>
        <TableHead className='text-right'>Given back</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {loading ? (
        <SkeletonRows columns={6} rows={6} />
      ) : (
        rows.map((row) => (
          <TableRow key={row.coupon.id} className='tabular-nums'>
            <TableCell className='whitespace-normal'>
              <CodeButton row={row} onOpen={onOpen} />
              <span className='text-muted-foreground block text-xs'>{offerText(row.coupon)}</span>
            </TableCell>
            <TableCell className='text-right'>{number(row.usage.orders)}</TableCell>
            <TableCell className='text-right font-semibold'>
              {wholeRupees(row.usage.discount_paise)}
            </TableCell>
            <TableCell className='text-right'>{wholeRupees(row.usage.item_total_paise)}</TableCell>
            <TableCell className='text-right'>{average(row)}</TableCell>
            <TableCell className='text-right'>{number(row.usage.given_back)}</TableCell>
          </TableRow>
        ))
      )}
    </TableBody>
  </Table>
);

function Cards({ rows, loading, onOpen }: Props) {
  if (loading) return <SkeletonCards label='Loading usage' />;
  return (
    <ul aria-label='Usage of each coupon' className='flex flex-col gap-2'>
      {rows.map((row) => (
        <li
          key={row.coupon.id}
          className='flex justify-between gap-3 rounded-lg border p-3 text-sm'
        >
          <div className='flex min-w-0 flex-col items-start gap-1'>
            <CodeButton row={row} onOpen={onOpen} />
            <span className='text-muted-foreground text-xs'>{offerText(row.coupon)}</span>
            <span className='text-muted-foreground text-xs'>
              {countOf(row.usage.orders, 'order')}, average {average(row)}
              {row.usage.given_back > 0 && `, ${number(row.usage.given_back)} given back`}
            </span>
          </div>
          <strong className='tabular-nums'>{wholeRupees(row.usage.discount_paise)}</strong>
        </li>
      ))}
    </ul>
  );
}
