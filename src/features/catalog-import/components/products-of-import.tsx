import Link from 'next/link';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@kiranamart/ui-web';
import { productHref } from '@/features/products/lib/paths';
import type { ImportTab } from '../lib/url-state';
import type { ImportProduct } from '../types';

/** What the last column says, per tab. */
const DETAILS: Record<
  Exclude<ImportTab, 'problems'>,
  { title: string | null; of: (product: ImportProduct) => string }
> = {
  changes: { title: 'What changes', of: ({ changed_columns: columns }) => columns.join(', ') },
  drafts: { title: 'Missing before it can be active', of: ({ missing }) => missing.join(', ') },
  new: { title: null, of: () => '' }
};

/** New, changed and draft products, with the lines they have in the file. */
export function ProductsOfImport({
  products,
  tab,
  linkProducts
}: {
  products: ImportProduct[];
  tab: Exclude<ImportTab, 'problems'>;
  linkProducts: boolean;
}) {
  const { title, of } = DETAILS[tab];
  const nameOf = ({ name, product_id: productId }: ImportProduct) =>
    productId && linkProducts ? (
      <Link href={productHref(productId)} className='underline-offset-4 hover:underline'>
        {name}
      </Link>
    ) : (
      name
    );
  return (
    <>
      <div className='hidden overflow-hidden rounded-lg border md:block'>
        <Table aria-label='Products'>
          <TableHeader className='bg-muted'>
            <TableRow>
              <TableHead>Product</TableHead>
              <TableHead>Lines</TableHead>
              {title && <TableHead>{title}</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.map((product) => (
              <TableRow key={product.id}>
                <TableCell className='font-medium break-words whitespace-normal'>
                  {nameOf(product)}
                </TableCell>
                <TableCell className='whitespace-normal tabular-nums'>
                  {product.lines.join(', ')}
                </TableCell>
                {title && <TableCell className='whitespace-normal'>{of(product)}</TableCell>}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <ul aria-label='Products' className='flex flex-col gap-2 md:hidden'>
        {products.map((product) => (
          <li key={product.id} className='flex flex-col gap-1 rounded-lg border p-3 text-sm'>
            <span className='font-medium break-words'>{nameOf(product)}</span>
            {title && (
              <span>
                {title}: {of(product)}
              </span>
            )}
            <span className='text-muted-foreground'>
              {product.lines.length === 1 ? 'Line' : 'Lines'} {product.lines.join(', ')}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}
