import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@kiranamart/ui-web';
import { CatalogStatusBadge } from '@/features/catalog-masters/shared/components/catalog-status-badge';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { formatPaise } from '../lib/money';
import type { Product } from '../types';
import { MissingBadge } from './missing-badge';

type PackSize = Product['pack_sizes'][number];

function Mrp({ paise }: { paise: PackSize['mrp_paise'] }) {
  return paise === null ? <MissingBadge /> : formatPaise(paise);
}

/** A table on a wide screen, cards on a phone. Hidden sizes come last. */
export function ProductPackSizesCard({
  product: { pack_sizes: all, sold_as: soldAs }
}: {
  product: Product;
}) {
  const loose = soldAs === 'loose';
  const mrp = loose ? 'Highest price' : 'MRP';
  const packSizes = all.toSorted(
    (a, b) => Number(a.status === 'hidden') - Number(b.status === 'hidden')
  );
  return (
    <InfoCard title='Pack sizes'>
      {packSizes.length === 0 ? (
        <p className='text-muted-foreground text-sm'>No pack sizes yet.</p>
      ) : (
        <>
          <div className='max-md:hidden'>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Size</TableHead>
                  <TableHead>{mrp}</TableHead>
                  <TableHead>SKU</TableHead>
                  {!loose && <TableHead>Barcode</TableHead>}
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {packSizes.map((one) => (
                  <TableRow key={one.id}>
                    <TableCell className='font-medium whitespace-normal'>{one.label}</TableCell>
                    <TableCell>
                      <Mrp paise={one.mrp_paise} />
                    </TableCell>
                    <TableCell>{one.sku}</TableCell>
                    {!loose && <TableCell>{one.barcode ?? '-'}</TableCell>}
                    <TableCell>
                      <CatalogStatusBadge status={one.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <ul className='flex flex-col divide-y md:hidden'>
            {packSizes.map((one) => (
              <li key={one.id} className='flex flex-col gap-0.5 py-2 text-sm first:pt-0 last:pb-0'>
                <span className='flex items-center justify-between gap-3'>
                  <strong>{one.label}</strong>
                  <span>
                    {mrp} <Mrp paise={one.mrp_paise} />
                  </span>
                </span>
                <span className='text-muted-foreground flex items-center justify-between gap-3'>
                  {one.sku}
                  {one.status === 'hidden' && <CatalogStatusBadge status='hidden' />}
                </span>
                {one.barcode && (
                  <span className='text-muted-foreground'>Barcode {one.barcode}</span>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </InfoCard>
  );
}
