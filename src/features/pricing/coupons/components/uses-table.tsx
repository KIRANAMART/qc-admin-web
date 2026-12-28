import Link from 'next/link';
import {
  Badge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@kiranamart/ui-web';
import {
  SkeletonCards,
  SkeletonRows
} from '@/features/catalog-masters/shared/components/list-skeletons';
import { formatWhen } from '@/features/audit-log/lib/format';
import { formatPaise } from '@/features/products/lib/money';
import { wholeRupees } from '../../settings/lib/text';
import type { CouponUse } from '../../types';

interface Props {
  uses: CouponUse[];
  loading: boolean;
  /** Without the right to open an order its number is only text. */
  linkOrders: boolean;
}

/** PRC-W3.3 the orders behind one coupon, newest first. */
export function UsesTable(props: Props) {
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

const storeOf = ({ store_name: name, store_code: code, city_name: city }: CouponUse) =>
  name ? `${name}, ${code}` : city ? `Vendors in ${city}` : 'Vendors only';
const customerOf = ({ customer_name: name }: CouponUse) => name ?? 'No name';

const OrderNumber = ({ use, link }: { use: CouponUse; link: boolean }) =>
  link ? (
    <Link
      href={`/dashboard/orders/${encodeURIComponent(use.order_id)}`}
      className='text-primary font-semibold hover:underline'
    >
      {use.order_number}
    </Link>
  ) : (
    <span className='font-semibold'>{use.order_number}</span>
  );

const UseBadge = ({ use: { status } }: { use: CouponUse }) => (
  <Badge variant={status === 'counted' ? 'success' : 'outline'}>
    {status === 'counted' ? 'Counted' : 'Given back'}
  </Badge>
);

const Rows = ({ uses, loading, linkOrders }: Props) => (
  <Table aria-label='Orders with this coupon' aria-busy={loading || undefined}>
    <TableHeader className='bg-muted'>
      <TableRow>
        <TableHead>Order</TableHead>
        <TableHead>Customer</TableHead>
        <TableHead>Store</TableHead>
        <TableHead className='text-right'>Item total</TableHead>
        <TableHead className='text-right'>Discount</TableHead>
        <TableHead>Use</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {loading ? (
        <SkeletonRows columns={6} rows={6} />
      ) : (
        uses.map((use) => (
          <TableRow key={use.order_id}>
            <TableCell>
              <OrderNumber use={use} link={linkOrders} />
              <span className='text-muted-foreground block text-xs'>
                {formatWhen(use.placed_at)}
              </span>
            </TableCell>
            <TableCell className='whitespace-normal'>
              {customerOf(use)}
              <span className='text-muted-foreground block text-xs'>{use.customer_phone}</span>
            </TableCell>
            <TableCell className='whitespace-normal'>{storeOf(use)}</TableCell>
            <TableCell className='text-right tabular-nums'>
              {formatPaise(use.item_total_paise)}
            </TableCell>
            <TableCell className='text-right tabular-nums'>
              {wholeRupees(use.discount_paise)}
            </TableCell>
            <TableCell>
              <UseBadge use={use} />
            </TableCell>
          </TableRow>
        ))
      )}
    </TableBody>
  </Table>
);

function Cards({ uses, loading, linkOrders }: Props) {
  if (loading) return <SkeletonCards label='Loading orders' />;
  return (
    <ul aria-label='Orders with this coupon' className='flex flex-col gap-2'>
      {uses.map((use) => (
        <li key={use.order_id} className='flex justify-between gap-3 rounded-lg border p-3 text-sm'>
          <div className='flex min-w-0 flex-col gap-1'>
            <OrderNumber use={use} link={linkOrders} />
            <span className='text-muted-foreground text-xs'>{formatWhen(use.placed_at)}</span>
            <span>
              {customerOf(use)} {use.customer_phone}
            </span>
            <span className='text-muted-foreground text-xs'>{storeOf(use)}</span>
          </div>
          <div className='flex shrink-0 flex-col items-end gap-1 tabular-nums'>
            <strong>{wholeRupees(use.discount_paise)}</strong>
            <span className='text-muted-foreground text-xs'>
              of {formatPaise(use.item_total_paise)}
            </span>
            <UseBadge use={use} />
          </div>
        </li>
      ))}
    </ul>
  );
}
