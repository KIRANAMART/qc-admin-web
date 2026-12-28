import type { ReactNode } from 'react';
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
import { formatDate } from '@/features/vendor-applications/lib/dates';
import type { VendorRate } from '../../types';
import { percentText } from '../lib/rate-text';

interface Props {
  rates: VendorRate[];
  loading: boolean;
  menu: (rate: VendorRate) => ReactNode;
}

/** PRC-W2.3 the vendors with their own rate; the same as cards on a phone. */
export function RatesTable(props: Props) {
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

const vendorHint = ({ vendor_number: number, city_name: city }: VendorRate) =>
  [number, city].filter(Boolean).join(' · ');
const setBy = ({ changed_by_name: name }: VendorRate) => name ?? 'The system';
const since = ({ changed_at: at }: VendorRate) => (at === null ? '' : formatDate(at));

const Rows = ({ rates, loading, menu }: Props) => (
  <Table aria-label='Vendors with their own rate' aria-busy={loading || undefined}>
    <TableHeader className='bg-muted'>
      <TableRow>
        <TableHead>Vendor</TableHead>
        <TableHead>Rate</TableHead>
        <TableHead>Set by</TableHead>
        <TableHead>Since</TableHead>
        <TableHead>
          <span className='sr-only'>Actions</span>
        </TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {loading ? (
        <SkeletonRows columns={5} rows={4} />
      ) : (
        rates.map((rate) => (
          <TableRow key={rate.vendor_id}>
            <TableCell className='whitespace-normal'>
              <span className='block font-medium'>{rate.vendor_name}</span>
              <span className='text-muted-foreground text-xs'>{vendorHint(rate)}</span>
              {!rate.active && <Suspended />}
            </TableCell>
            <TableCell className='font-medium tabular-nums'>{percentText(rate.percent)}</TableCell>
            <TableCell>{setBy(rate)}</TableCell>
            <TableCell>{since(rate)}</TableCell>
            <TableCell className='text-right'>{menu(rate)}</TableCell>
          </TableRow>
        ))
      )}
    </TableBody>
  </Table>
);

function Cards({ rates, loading, menu }: Props) {
  if (loading) return <SkeletonCards label='Loading vendor rates' />;
  return (
    <ul aria-label='Vendors with their own rate' className='flex flex-col gap-2'>
      {rates.map((rate) => (
        <li key={rate.vendor_id} className='flex items-start gap-2 rounded-lg border p-3 text-sm'>
          <div className='flex min-w-0 flex-1 flex-col gap-1'>
            <span className='font-semibold break-words'>{rate.vendor_name}</span>
            <span className='text-muted-foreground text-xs'>{vendorHint(rate)}</span>
            <strong>{percentText(rate.percent)}</strong>
            <span className='text-muted-foreground text-xs'>
              {setBy(rate)}, since {since(rate)}
            </span>
            {!rate.active && (
              <span>
                <Suspended />
              </span>
            )}
          </div>
          {menu(rate)}
        </li>
      ))}
    </ul>
  );
}

const Suspended = () => (
  <Badge variant='warning' className='md:ml-2'>
    Suspended
  </Badge>
);
