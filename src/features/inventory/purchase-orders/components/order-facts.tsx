import Link from 'next/link';
import { storeName } from '@/features/pricing/shared/lib/pack-size';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { formatDate } from '@/features/vendor-applications/lib/dates';
import { FactList } from '../../shared/components/fact-list';
import { receiptHref, supplierHref } from '../../shared/lib/paths';
import type { BuyingAbilities, PurchaseOrderDetail } from '../../types';
import { lateText } from '../lib/order-text';

const LINK = 'underline underline-offset-4';

export function OrderFacts({
  detail: { order, receipts },
  abilities
}: {
  detail: PurchaseOrderDetail;
  abilities: BuyingAbilities;
}) {
  const late = lateText(order);
  return (
    <InfoCard title='Order'>
      <FactList
        facts={[
          [
            'Supplier',
            abilities.canViewSuppliers ? (
              <Link href={supplierHref(order.supplier.id)} className={LINK}>
                {order.supplier.name}
              </Link>
            ) : (
              order.supplier.name
            )
          ],
          ['Store', storeName(order.store)],
          [
            'Delivery on',
            <>
              {formatDate(order.expected_on)}{' '}
              {late && <strong className='text-destructive'>{late}</strong>}
            </>
          ],
          ['Note', order.note],
          ['Approved by', order.approved_by_name],
          [
            'Goods inward',
            receipts.length === 0 ? null : (
              <ul className='flex flex-col gap-1'>
                {receipts.map(({ id, number, status }) => (
                  <li key={id}>
                    {abilities.canViewReceipts ? (
                      <Link href={receiptHref(number)} className={LINK}>
                        {number}
                      </Link>
                    ) : (
                      number
                    )}
                    {status === 'counting' && ', counting now'}
                  </li>
                ))}
              </ul>
            )
          ]
        ]}
      />
    </InfoCard>
  );
}
