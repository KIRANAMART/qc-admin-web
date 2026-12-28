import Link from 'next/link';
import type { ReactNode } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@kiranamart/ui-web';
import { formatWhen } from '@/features/audit-log/lib/format';
import {
  SkeletonCards,
  SkeletonRows
} from '@/features/catalog-masters/shared/components/list-skeletons';
import { formatPaise } from '@/features/products/lib/money';
import { formatDate } from '@/features/vendor-applications/lib/dates';
import { TwoLines } from '../../shared/components/two-lines';
import { purchaseOrderHref } from '../../shared/lib/paths';
import type { PurchaseOrder } from '../../types';
import { lateText } from '../lib/order-text';
import { PurchaseOrderBadge } from './order-status-badge';

interface Props {
  orders: PurchaseOrder[];
  loading: boolean;
  /** Only when orders of several stores are listed. */
  showStore: boolean;
  menu: (order: PurchaseOrder) => ReactNode;
}

/** One line per order. Cards on a phone. */
export function OrdersTable(props: Props) {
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

const Number = ({ number }: Pick<PurchaseOrder, 'number'>) => (
  <Link
    href={purchaseOrderHref(number)}
    className='font-medium whitespace-nowrap underline-offset-4 hover:underline'
  >
    {number}
  </Link>
);

const received = ({ received_pieces: came, pieces }: PurchaseOrder) =>
  `${came.toLocaleString('en-IN')} of ${pieces.toLocaleString('en-IN')}`;

const Late = ({ order }: { order: PurchaseOrder }) => {
  const text = lateText(order);
  return text && <strong className='text-destructive font-medium'>{text}</strong>;
};

function Rows({ orders, loading, showStore, menu }: Props) {
  return (
    <Table aria-label='Purchase orders' aria-busy={loading || undefined}>
      <TableHeader className='bg-muted'>
        <TableRow>
          <TableHead>Order</TableHead>
          <TableHead>Supplier</TableHead>
          <TableHead>Delivery</TableHead>
          <TableHead className='text-right'>Received</TableHead>
          <TableHead className='text-right'>Total with GST</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>
            <span className='sr-only'>Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {loading ? (
          <SkeletonRows columns={7} rows={8} />
        ) : (
          orders.map((order) => (
            <TableRow key={order.id}>
              <TableCell>
                <TwoLines second={formatWhen(order.created_at)}>
                  <Number number={order.number} />
                </TwoLines>
              </TableCell>
              <TableCell className='min-w-40 whitespace-normal'>
                <TwoLines second={showStore && order.store.name}>{order.supplier.name}</TwoLines>
              </TableCell>
              <TableCell>
                <TwoLines second={<Late order={order} />}>{formatDate(order.expected_on)}</TwoLines>
              </TableCell>
              <TableCell className='text-right tabular-nums'>{received(order)}</TableCell>
              <TableCell className='text-right tabular-nums'>
                {formatPaise(order.total_paise)}
              </TableCell>
              <TableCell>
                <PurchaseOrderBadge order={order} />
              </TableCell>
              <TableCell className='text-right'>{menu(order)}</TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}

function Cards({ orders, loading, showStore, menu }: Props) {
  if (loading) return <SkeletonCards label='Loading orders' />;
  return (
    <ul aria-label='Purchase orders' className='flex flex-col gap-2'>
      {orders.map((order) => (
        <li
          key={order.id}
          className='flex items-start justify-between gap-3 rounded-lg border p-3 text-sm'
        >
          <div className='flex min-w-0 flex-col items-start gap-1'>
            <span className='flex flex-wrap items-center gap-2'>
              <Number number={order.number} />
              <PurchaseOrderBadge order={order} />
            </span>
            <span>{order.supplier.name}</span>
            {showStore && <span className='text-muted-foreground text-xs'>{order.store.name}</span>}
            <span>
              Delivery {formatDate(order.expected_on)} <Late order={order} />
            </span>
            <span className='text-muted-foreground text-xs'>
              {received(order)} pieces, {formatPaise(order.total_paise)}
            </span>
          </div>
          {menu(order)}
        </li>
      ))}
    </ul>
  );
}
