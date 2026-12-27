import Link from 'next/link';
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
import { productHref } from '@/features/products/lib/paths';
import type { Product } from '@/features/products/types';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { compareRows, sameSizes, savedSizes, sentSizes } from '../lib/compare';
import { isNewBrand } from '../lib/labels';
import type { ProductRequest } from '../types';
import { PhotoStrip } from './photo-strip';
import { SizeLines } from './size-lines';

interface Row {
  label: string;
  sent: ReactNode;
  saved: ReactNode;
  /** Null for the photos: only a person can compare those. */
  same: boolean | null;
}

function toRows(
  request: ProductRequest,
  product: Product | null,
  onOpenPhoto: (index: number) => void
): Row[] {
  const text = compareRows(request, product);
  const at = text.findIndex(({ label }) => label === 'Sold as') + 1;
  return [
    {
      label: 'Photos',
      sent: (
        <PhotoStrip
          photos={request.photos.map(({ id, url }, index) => ({
            id,
            url,
            label: `photo ${index + 1} of the vendor`
          }))}
          onOpen={onOpenPhoto}
        />
      ),
      saved: product && (
        <PhotoStrip
          photos={product.images.map(({ image }, index) => ({
            id: image.id,
            url: image.sizes?.thumb ?? null,
            label: `Catalog image ${index + 1}`
          }))}
        />
      ),
      same: null
    },
    ...text.slice(0, at).map((row) => ({
      ...row,
      sent:
        row.label === 'Brand' && isNewBrand(request) ? (
          <span className='flex flex-col'>
            {row.sent}
            <span className='text-xs font-medium'>Not in Brands yet</span>
          </span>
        ) : (
          row.sent
        )
    })),
    {
      label: 'Pack sizes',
      sent: <SizeLines sizes={sentSizes(request)} />,
      saved: product && <SizeLines sizes={savedSizes(product)} />,
      same: product !== null && sameSizes(request, product)
    },
    ...text.slice(at)
  ];
}

/** The vendor's answers beside the catalog product, or alone when there is nothing to compare with. */
export function CompareCard({
  request,
  product,
  linkProduct,
  onOpenPhoto
}: {
  request: ProductRequest;
  product: Product | null;
  linkProduct: boolean;
  onOpenPhoto: (index: number) => void;
}) {
  const rows = toRows(request, product, onOpenPhoto);
  const title = product ? 'Compare' : 'What the vendor sent';
  return (
    <InfoCard title={title}>
      <div className='hidden md:block'>
        <Table aria-label={title} className='table-fixed'>
          <TableHeader>
            <TableRow>
              <TableHead className={product ? 'w-[14%]' : 'w-[20%]'}>
                <span className='sr-only'>Detail</span>
              </TableHead>
              <TableHead>From the vendor</TableHead>
              {product && (
                <>
                  <TableHead className='whitespace-normal'>
                    In the catalog:{' '}
                    {linkProduct ? (
                      <Link
                        href={productHref(product.number)}
                        className='text-primary hover:underline'
                      >
                        {product.name}
                      </Link>
                    ) : (
                      product.name
                    )}
                  </TableHead>
                  <TableHead className='w-24'>
                    <span className='sr-only'>Same or different</span>
                  </TableHead>
                </>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map(({ label, sent, saved, same }) => (
              <TableRow key={label}>
                <TableHead scope='row' className='text-muted-foreground py-3 align-top font-normal'>
                  {label}
                </TableHead>
                <TableCell className='align-top break-words whitespace-normal'>{sent}</TableCell>
                {product && (
                  <>
                    <TableCell className='align-top break-words whitespace-normal'>
                      {saved}
                    </TableCell>
                    <TableCell className='align-top'>
                      <Verdict same={same} />
                    </TableCell>
                  </>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <dl className='flex flex-col divide-y md:hidden'>
        {rows.map(({ label, sent, saved, same }) => (
          <div key={label} className='flex flex-col gap-1.5 py-3 text-sm first:pt-0'>
            <dt className='text-muted-foreground flex items-center justify-between text-xs'>
              {label}
              {product && <Verdict same={same} />}
            </dt>
            {product && same !== true ? (
              <dd className='grid min-w-0 grid-cols-[4rem_minmax(0,1fr)] gap-x-2 gap-y-1.5 break-words'>
                <span className='text-muted-foreground text-xs'>Vendor</span>
                <div className='min-w-0'>{sent}</div>
                <span className='text-muted-foreground text-xs'>Catalog</span>
                <div className='min-w-0'>{saved}</div>
              </dd>
            ) : (
              <dd className='min-w-0 break-words'>{sent}</dd>
            )}
          </div>
        ))}
      </dl>
    </InfoCard>
  );
}

function Verdict({ same }: { same: boolean | null }) {
  if (same === null) return null;
  return same ? (
    <span className='text-muted-foreground text-xs'>Same</span>
  ) : (
    <Badge variant='warning'>Different</Badge>
  );
}
