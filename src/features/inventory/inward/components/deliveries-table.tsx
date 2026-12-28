import Link from 'next/link';
import {
  Badge,
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@kiranamart/ui-web';
import { formatWhen } from '@/features/audit-log/lib/format';
import {
  SkeletonCards,
  SkeletonRows
} from '@/features/catalog-masters/shared/components/list-skeletons';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { daysUntil, formatDate } from '@/features/vendor-applications/lib/dates';
import { TwoLines } from '../../shared/components/two-lines';
import { purchaseOrderHref } from '../../shared/lib/paths';
import type { BuyingAbilities, ExpectedDelivery } from '../../types';

interface Props {
  deliveries: ExpectedDelivery[];
  loading: boolean;
  showStore: boolean;
  abilities: BuyingAbilities;
  /** Id of the order that is being opened. */
  starting: string | null;
  onReceive: (orderId: string) => void;
}

/** Orders of which something still has to come. A store worker starts here when the van arrives. */
export function DeliveriesTable(props: Props) {
  const { deliveries, loading, showStore, abilities } = props;
  const number = (one: ExpectedDelivery) =>
    abilities.canViewOrders ? (
      <Link href={purchaseOrderHref(one.number)} className='underline underline-offset-4'>
        {one.number}
      </Link>
    ) : (
      one.number
    );
  const second = (one: ExpectedDelivery) =>
    [
      showStore && one.store.name,
      one.receipt && `${one.receipt.started_by_name}, since ${formatWhen(one.receipt.started_at)}`
    ]
      .filter(Boolean)
      .join(' · ');
  return (
    <>
      <div className='hidden overflow-hidden rounded-lg border md:block'>
        <Table aria-label='Deliveries to receive' aria-busy={loading || undefined}>
          <TableHeader className='bg-muted'>
            <TableRow>
              <TableHead>Order</TableHead>
              <TableHead>Supplier</TableHead>
              <TableHead>To come</TableHead>
              <TableHead>Delivery</TableHead>
              <TableHead>Status</TableHead>
              {abilities.canReceive && (
                <TableHead>
                  <span className='sr-only'>Actions</span>
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <SkeletonRows columns={abilities.canReceive ? 6 : 5} rows={6} />
            ) : (
              deliveries.map((one) => (
                <TableRow key={one.purchase_order_id}>
                  <TableCell>{number(one)}</TableCell>
                  <TableCell className='min-w-40 whitespace-normal'>
                    <TwoLines second={second(one)}>{one.supplier.name}</TwoLines>
                  </TableCell>
                  <TableCell>{toCome(one)}</TableCell>
                  <TableCell>{dayText(one.expected_on)}</TableCell>
                  <TableCell>
                    <DeliveryBadge delivery={one} />
                  </TableCell>
                  {abilities.canReceive && (
                    <TableCell className='text-right'>
                      <ReceiveButton delivery={one} {...props} />
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <div className='md:hidden'>
        {loading ? (
          <SkeletonCards label='Loading deliveries' />
        ) : (
          <ul aria-label='Deliveries to receive' className='flex flex-col gap-2'>
            {deliveries.map((one) => (
              <li
                key={one.purchase_order_id}
                className='flex flex-col gap-1.5 rounded-lg border p-3 text-sm'
              >
                <span className='flex items-start justify-between gap-2'>
                  <strong className='font-medium'>{one.supplier.name}</strong>
                  <DeliveryBadge delivery={one} />
                </span>
                <span>
                  {number(one)}, {toCome(one)}
                </span>
                <span className='text-muted-foreground text-xs'>
                  Delivery {dayText(one.expected_on)}
                  {second(one) && ` · ${second(one)}`}
                </span>
                {abilities.canReceive && <ReceiveButton delivery={one} {...props} />}
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

const toCome = ({ pieces, products }: ExpectedDelivery) =>
  `${countOf(pieces, 'piece')}, ${countOf(products, 'product')}`;

function dayText(day: string) {
  const days = daysUntil(day);
  return days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : formatDate(day);
}

function DeliveryBadge({ delivery: { receipt, late } }: { delivery: ExpectedDelivery }) {
  if (receipt) return <Badge variant='info'>Receiving</Badge>;
  return late ? (
    <Badge variant='destructive'>Late</Badge>
  ) : (
    <Badge variant='outline'>Expected</Badge>
  );
}

function ReceiveButton({
  delivery: { purchase_order_id: id, number, receipt, late, expected_on: day },
  starting,
  onReceive
}: Pick<Props, 'starting' | 'onReceive'> & { delivery: ExpectedDelivery }) {
  const label = receipt ? 'Go on' : 'Receive';
  return (
    <Button
      type='button'
      // Those that are due stand out.
      variant={receipt || late || daysUntil(day) <= 0 ? 'default' : 'outline'}
      className='max-md:mt-1 max-md:h-11'
      aria-label={`${label}, ${number}`}
      disabled={starting !== null}
      loading={starting === id}
      onClick={() => onReceive(id)}
    >
      {label}
    </Button>
  );
}
