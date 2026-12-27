'use client';

import type { ReactNode } from 'react';
import {
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@kiranamart/ui-web';
import { SortHead, type SortState } from '@/components/sort-head';
import { formatWhen, formatWhenFull } from '@/features/audit-log/lib/format';
import { SkeletonRows } from '../../shared/components/list-skeletons';
import { ProductsLink } from '../../shared/components/products-link';
import { productsHref } from '../../shared/lib/paths';
import { formatHsn } from '../lib/hsn';
import type { TaxSort } from '../lib/url-state';
import type { TaxClass } from '../types';

/** CAT-W1.4 rows from 768 px up. */
export function TaxClassesTable({
  taxClasses,
  loading,
  sort,
  onSort,
  onOpen,
  canViewProducts,
  menu
}: {
  taxClasses: TaxClass[];
  loading: boolean;
  sort: SortState<TaxSort>;
  onSort: (by: TaxSort) => void;
  onOpen: (taxClass: TaxClass) => void;
  canViewProducts: boolean;
  menu: (taxClass: TaxClass) => ReactNode;
}) {
  return (
    <div className='overflow-hidden rounded-lg border'>
      <Table aria-label='Tax classes' aria-busy={loading || undefined}>
        <TableHeader className='bg-muted'>
          <TableRow>
            <SortHead by='name' label='Tax class' sort={sort} onSort={onSort} />
            <SortHead by='hsn_code' label='HSN code' sort={sort} onSort={onSort} />
            <TableHead>GST rate</TableHead>
            <TableHead>Products</TableHead>
            <TableHead>Updated</TableHead>
            <TableHead>
              <span className='sr-only'>Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <SkeletonRows columns={6} />
          ) : (
            taxClasses.map((taxClass) => (
              <TableRow key={taxClass.id}>
                <TableCell>
                  <Button
                    variant='link'
                    className='h-auto px-0 text-left whitespace-normal'
                    onClick={() => onOpen(taxClass)}
                  >
                    {taxClass.name}
                  </Button>
                </TableCell>
                <TableCell>{formatHsn(taxClass.hsn_code)}</TableCell>
                <TableCell className='font-semibold'>{taxClass.gst_rate}%</TableCell>
                <TableCell>
                  <ProductsLink
                    name={taxClass.name}
                    count={taxClass.products}
                    href={canViewProducts ? productsHref('tax_class', taxClass.id) : null}
                  />
                </TableCell>
                <TableCell
                  title={formatWhenFull(taxClass.updated_at)}
                  className='whitespace-nowrap'
                >
                  {formatWhen(taxClass.updated_at)}
                </TableCell>
                <TableCell className='text-right'>{menu(taxClass)}</TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
