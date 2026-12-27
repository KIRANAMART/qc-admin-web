import { brandName } from '@/features/products/lib/format';
import { formatPaise } from '@/features/products/lib/money';
import { sizeKey, sizeLabel } from '@/features/products/lib/pack-size';
import type { Product } from '@/features/products/types';
import type { ProductRequest, RequestSize } from '../types';
import { brandText } from './labels';

/** One line of the compare table as text; `saved` is null while there is nothing to compare with. */
export interface CompareRow {
  label: string;
  sent: string;
  saved: string | null;
  same: boolean;
}

export interface SizeLine {
  id: string;
  title: string;
  barcode: string | null;
}

type SavedSize = Product['pack_sizes'][number];

/** Capital letters, spaces and punctuation at the end don't count as different. */
const plain = (text: string) =>
  text
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[.,;]+$/, '');

const code = (barcode: string | null) => barcode?.replace(/\s+/g, '') || null;
const SOLD_AS = { packed: 'Packed', loose: 'Loose' } as const;

/** The rows of plain text, in the order of the product form. */
export function compareRows(request: ProductRequest, product: Product | null): CompareRow[] {
  const row = (
    label: string,
    sent: string | null,
    saved: string | null | undefined
  ): CompareRow => ({
    label,
    sent: sent?.trim() || '-',
    saved: product ? saved?.trim() || '-' : null,
    same: plain(sent ?? '') === plain(saved ?? '')
  });
  const answers = request.attributes.map(({ attribute_id: id, name, display }) =>
    row(name, display, product?.attributes.find((one) => one.attribute_id === id)?.display)
  );
  // Only the catalog has these. The vendor was not asked, or left them empty.
  const more = (product?.attributes ?? [])
    .filter(({ attribute_id: id }) => !request.attributes.some((one) => one.attribute_id === id))
    .map(({ name, display }) => row(name, null, display));

  const { label } = request;
  const labelRows =
    request.sold_as === 'loose' && product?.sold_as !== 'packed'
      ? []
      : [
          row('Maker', label.maker, product?.label.maker),
          row('Care', label.care, product?.label.care),
          ...(request.category.food || product?.category.food
            ? [
                row('FSSAI', label.fssai, product?.label.fssai),
                row('Ingredients', label.ingredients, product?.label.ingredients)
              ]
            : [])
        ];
  return [
    row('Name', request.name, product?.name),
    row('Brand', brandText(request), product && brandName(product)),
    row('Category', request.category.path.join(' / '), product?.category.path.join(' / ')),
    row('Sold as', SOLD_AS[request.sold_as], product && SOLD_AS[product.sold_as]),
    ...answers,
    ...more,
    ...labelRows
  ];
}

const isSameSize = (sent: RequestSize, saved: SavedSize) =>
  sizeKey(sent.size, sent.unit) === sizeKey(saved.size, saved.unit);

/** Every size the vendor sent is there with the same MRP and barcode. A size more is no difference. */
export const sameSizes = (request: ProductRequest, product: Product) =>
  request.sizes.every((sent) =>
    product.pack_sizes.some(
      (saved) =>
        isSameSize(sent, saved) &&
        sent.mrp_paise === saved.mrp_paise &&
        (!code(sent.barcode) || code(sent.barcode) === code(saved.barcode))
    )
  );

const mrpText = (paise: number | null) => (paise === null ? 'no MRP' : `MRP ${formatPaise(paise)}`);

export const sentSizes = ({ sizes }: ProductRequest): SizeLine[] =>
  sizes.map(({ id, size, unit, mrp_paise: mrp, barcode }) => ({
    id,
    title: `${sizeLabel(size, unit)}, ${mrpText(mrp)}`,
    barcode
  }));

export const savedSizes = ({ pack_sizes: sizes }: Product): SizeLine[] =>
  sizes.map(({ id, label, mrp_paise: mrp, barcode, status }) => ({
    id,
    title: `${label}, ${mrpText(mrp)}${status === 'hidden' ? ' (hidden)' : ''}`,
    barcode
  }));

export interface SizeMatch {
  packSizeId: string;
  same: 'barcode' | 'size';
}

/** The pack size of the product that a sent size already is; the barcode is the surest sign. */
export function matchSize(sent: RequestSize, product: Product): SizeMatch | null {
  const onSale = product.pack_sizes.filter(({ status }) => status === 'active');
  const barcode = code(sent.barcode);
  const byCode = barcode && onSale.find((saved) => code(saved.barcode) === barcode);
  if (byCode) return { packSizeId: byCode.id, same: 'barcode' };
  const bySize = onSale.filter((saved) => isSameSize(sent, saved));
  // Two flavours of 500 ml: the reviewer has to look.
  return bySize.length === 1 ? { packSizeId: bySize[0]!.id, same: 'size' } : null;
}

/** Why a vendor can't be added to this product; null when it is fine. */
export function mergeProblem(request: ProductRequest, product: Product): string | null {
  if (product.status !== 'active') {
    return `${product.name} is ${product.status === 'draft' ? 'a draft' : 'hidden'}. Make it active first, then add the vendor to it.`;
  }
  if (product.sold_as !== request.sold_as) {
    return `${product.name} is sold ${product.sold_as}, the vendor sells it ${request.sold_as}.`;
  }
  return null;
}
