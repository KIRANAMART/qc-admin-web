'use client';

import type { ReactNode } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@kiranamart/ui-web';
import { SortHead, type SortState } from '@/components/sort-head';
import { formatWhen, formatWhenFull } from '@/features/audit-log/lib/format';
import { SkeletonRows } from '@/features/catalog-masters/shared/components/list-skeletons';
import { categoryParts } from '../lib/format';
import { mrpText, packSizesText, statusText } from '../lib/list-text';
import type { ProductSort } from '../lib/url-state';
import type { ProductListItem } from '../types';
import { ProductCell } from './product-cell';
import { ProductStatusBadge } from './product-status-badge';

/** CAT-W2.1 rows from 768 px up. */
export function ProductsTable({
  products,
  loading,
  sort,
  onSort,
  menu
}: {
  products: ProductListItem[];
  loading: boolean;
  sort: SortState<ProductSort>;
  onSort: (by: ProductSort) => void;
  menu: (product: ProductListItem) => ReactNode;
}) {
  return (
    <div className='overflow-hidden rounded-lg border'>
      <Table aria-label='Products' aria-busy={loading || undefined}>
        <TableHeader className='bg-muted'>
          <TableRow>
            <SortHead by='name' label='Product' sort={sort} onSort={onSort} />
            <TableHead>Category</TableHead>
            <TableHead>Pack sizes</TableHead>
            <TableHead>Status</TableHead>
            <SortHead by='updated_at' label='Updated' sort={sort} onSort={onSort} />
            <TableHead>
              <span className='sr-only'>Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <SkeletonRows columns={6} rows={10} />
          ) : (
            products.map((product) => {
              const category = categoryParts(product.category.path);
              return (
                <TableRow key={product.id}>
                  <TableCell className='min-w-56'>
                    <ProductCell product={product} />
                  </TableCell>
                  <TableCell className='whitespace-normal'>
                    <TwoLines first={category.name} second={category.above} />
                  </TableCell>
                  <TableCell>
                    <TwoLines first={packSizesText(product)} second={mrpText(product)} />
                  </TableCell>
                  <TableCell className='max-w-52 whitespace-normal'>
                    <TwoLines
                      first={<ProductStatusBadge status={product.status} />}
                      second={statusText(product)}
                    />
                  </TableCell>
                  <TableCell
                    title={formatWhenFull(product.updated_at)}
                    className='whitespace-nowrap'
                  >
                    {formatWhen(product.updated_at)}
                  </TableCell>
                  <TableCell className='text-right'>{menu(product)}</TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}

const TwoLines = ({ first, second }: { first: ReactNode; second: string | null }) => (
  <div className='flex flex-col items-start gap-0.5'>
    {first}
    {second && <span className='text-muted-foreground text-xs'>{second}</span>}
  </div>
);
