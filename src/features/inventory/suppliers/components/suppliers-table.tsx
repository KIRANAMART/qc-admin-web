import Link from 'next/link';
import type { ReactNode } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@kiranamart/ui-web';
import {
  SkeletonCards,
  SkeletonRows
} from '@/features/catalog-masters/shared/components/list-skeletons';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { formatPaise } from '@/features/products/lib/money';
import { TwoLines } from '../../shared/components/two-lines';
import { supplierHref } from '../../shared/lib/paths';
import type { Supplier } from '../../types';
import { phoneText, sellsText } from '../lib/supplier-text';
import { SupplierMarks } from './supplier-marks';

interface Props {
  suppliers: Supplier[];
  loading: boolean;
  menu: (supplier: Supplier) => ReactNode;
}

/** One line per supplier. Cards on a phone. */
export function SuppliersTable(props: Props) {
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

const about = ({ sells, cities }: Supplier) =>
  `${sellsText(sells)} · ${cities.map(({ name }) => name).join(', ')}`;

const Name = ({ supplier: { id, name } }: { supplier: Supplier }) => (
  <Link href={supplierHref(id)} className='font-medium underline-offset-4 hover:underline'>
    {name}
  </Link>
);

function Rows({ suppliers, loading, menu }: Props) {
  return (
    <Table aria-label='Suppliers' aria-busy={loading || undefined}>
      <TableHeader className='bg-muted'>
        <TableRow>
          <TableHead>Supplier</TableHead>
          <TableHead>GSTIN</TableHead>
          <TableHead>Contact</TableHead>
          <TableHead className='text-right'>Open orders</TableHead>
          <TableHead className='text-right'>Bought, 90 days</TableHead>
          <TableHead>
            <span className='sr-only'>Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {loading ? (
          <SkeletonRows columns={6} rows={8} />
        ) : (
          suppliers.map((supplier) => (
            <TableRow key={supplier.id}>
              <TableCell className='min-w-56 whitespace-normal'>
                <TwoLines second={about(supplier)}>
                  <Name supplier={supplier} />
                </TwoLines>
                <div className='mt-1 empty:hidden'>
                  <SupplierMarks supplier={supplier} />
                </div>
              </TableCell>
              <TableCell className='text-xs'>
                {supplier.gstin ?? <span className='text-muted-foreground'>Not registered</span>}
              </TableCell>
              <TableCell>
                <TwoLines second={phoneText(supplier.phone)}>{supplier.contact_name}</TwoLines>
              </TableCell>
              <TableCell className='text-right tabular-nums'>{supplier.open_orders}</TableCell>
              <TableCell className='text-right tabular-nums'>
                {formatPaise(supplier.bought_paise)}
              </TableCell>
              <TableCell className='text-right'>{menu(supplier)}</TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}

function Cards({ suppliers, loading, menu }: Props) {
  if (loading) return <SkeletonCards label='Loading suppliers' />;
  return (
    <ul aria-label='Suppliers' className='flex flex-col gap-2'>
      {suppliers.map((supplier) => (
        <li
          key={supplier.id}
          className='flex items-start justify-between gap-3 rounded-lg border p-3 text-sm'
        >
          <div className='flex min-w-0 flex-col items-start gap-1'>
            <Name supplier={supplier} />
            <span className='text-muted-foreground text-xs'>{about(supplier)}</span>
            <span>
              {supplier.contact_name}, {phoneText(supplier.phone)}
            </span>
            <span className='text-muted-foreground text-xs'>
              {countOf(supplier.open_orders, 'open order')}
            </span>
            <SupplierMarks supplier={supplier} />
          </div>
          {menu(supplier)}
        </li>
      ))}
    </ul>
  );
}
