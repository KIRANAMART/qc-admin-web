'use client';

import Link from 'next/link';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { formatDate } from '@/features/vendor-applications/lib/dates';
import { useOrderList } from '../../purchase-orders/api/use-order-list';
import { PurchaseOrderBadge } from '../../purchase-orders/components/order-status-badge';
import { purchaseOrderHref, purchaseOrdersHref } from '../../shared/lib/paths';

const SHOWN = 5;

/** The last orders of one supplier, of all stores this person looks after. */
export function SupplierOrders({ supplierId }: { supplierId: string }) {
  const { data, isError } = useOrderList({
    tab: 'all',
    storeId: null,
    supplierId,
    search: '',
    page: 1,
    perPage: SHOWN
  });
  return (
    <InfoCard title='Orders'>
      {isError ? (
        <p className='text-muted-foreground text-sm'>Couldn&apos;t load the orders.</p>
      ) : !data ? (
        <p role='status' className='text-muted-foreground text-sm'>
          Loading…
        </p>
      ) : data.data.length === 0 ? (
        <p className='text-muted-foreground text-sm'>No orders in the last 90 days.</p>
      ) : (
        <div className='flex flex-col gap-3 text-sm'>
          <ul className='flex flex-col divide-y'>
            {data.data.map((order) => (
              <li
                key={order.id}
                className='flex items-center justify-between gap-3 py-2 first:pt-0'
              >
                <span className='flex flex-col'>
                  <Link
                    href={purchaseOrderHref(order.number)}
                    className='font-medium underline-offset-4 hover:underline'
                  >
                    {order.number}
                  </Link>
                  <span className='text-muted-foreground text-xs'>
                    {order.store.name}, delivery {formatDate(order.expected_on)}
                  </span>
                </span>
                <PurchaseOrderBadge order={order} />
              </li>
            ))}
          </ul>
          <Link
            href={purchaseOrdersHref({ store: 'all', status: 'all', supplier: supplierId })}
            className='underline underline-offset-4'
          >
            All orders
          </Link>
        </div>
      )}
    </InfoCard>
  );
}
