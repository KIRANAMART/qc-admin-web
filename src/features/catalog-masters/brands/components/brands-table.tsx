'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@kiranamart/ui-web';
import { SortHead, type SortState } from '@/components/sort-head';
import { formatWhen, formatWhenFull } from '@/features/audit-log/lib/format';
import { CatalogPicture } from '../../shared/components/catalog-picture';
import { CatalogStatusBadge } from '../../shared/components/catalog-status-badge';
import { SkeletonRows } from '../../shared/components/list-skeletons';
import { ProductsLink } from '../../shared/components/products-link';
import { productsHref } from '../../shared/lib/paths';
import type { CatalogAbilities } from '../../shared/types';
import { editBrandHref } from '../lib/paths';
import { priceRuleLabel } from '../lib/price-rule';
import type { BrandSort } from '../lib/url-state';
import type { Brand } from '../types';

/** CAT-W1.2 rows from 768 px up. */
export function BrandsTable({
  brands,
  loading,
  sort,
  onSort,
  abilities,
  menu
}: {
  brands: Brand[];
  loading: boolean;
  sort: SortState<BrandSort>;
  onSort: (by: BrandSort) => void;
  abilities: CatalogAbilities;
  menu: (brand: Brand) => ReactNode;
}) {
  return (
    <div className='overflow-hidden rounded-lg border'>
      <Table aria-label='Brands' aria-busy={loading || undefined}>
        <TableHeader className='bg-muted'>
          <TableRow>
            <SortHead by='name' label='Brand' sort={sort} onSort={onSort} />
            <SortHead by='products' label='Products' sort={sort} onSort={onSort} />
            <TableHead>Selling price</TableHead>
            <TableHead>Status</TableHead>
            <SortHead by='updated_at' label='Updated' sort={sort} onSort={onSort} />
            <TableHead>
              <span className='sr-only'>Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <SkeletonRows columns={6} />
          ) : (
            brands.map((brand) => (
              <TableRow key={brand.id}>
                <TableCell>
                  <div className='flex items-center gap-2.5'>
                    <CatalogPicture image={brand.image} name={brand.name} />
                    <div className='flex flex-col'>
                      {abilities.canEdit ? (
                        <Link
                          href={editBrandHref(brand.id)}
                          className='text-primary font-medium hover:underline'
                        >
                          {brand.name}
                        </Link>
                      ) : (
                        <span className='font-medium'>{brand.name}</span>
                      )}
                      {brand.registered && (
                        <span className='text-muted-foreground text-xs'>Registered brand</span>
                      )}
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <ProductsLink
                    name={brand.name}
                    count={brand.products}
                    href={abilities.canViewProducts ? productsHref('brand', brand.id) : null}
                  />
                </TableCell>
                <TableCell>{priceRuleLabel(brand)}</TableCell>
                <TableCell>
                  <CatalogStatusBadge status={brand.status} />
                </TableCell>
                <TableCell title={formatWhenFull(brand.updated_at)} className='whitespace-nowrap'>
                  {formatWhen(brand.updated_at)}
                </TableCell>
                <TableCell className='text-right'>{menu(brand)}</TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
