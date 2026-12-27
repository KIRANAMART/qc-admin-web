import type { LabelRole, Product, ProductListItem, ProductStatus } from '../types';

export const PRODUCT_STATUSES = [
  'active',
  'draft',
  'hidden'
] as const satisfies readonly ProductStatus[];

export const STATUS_LABELS: Record<ProductStatus, string> = {
  active: 'Active',
  draft: 'Draft',
  hidden: 'Hidden'
};

export const LABEL_ROLES: Record<LabelRole, string> = {
  manufacturer: 'Manufacturer',
  packer: 'Packer',
  importer: 'Importer'
};

export const brandName = ({ brand, unbranded }: Pick<Product, 'brand' | 'unbranded'>) =>
  brand?.name ?? (unbranded ? 'No brand' : 'No brand picked');

/** The last word of a branch and where it is: "Toned milk", "Dairy, bread and eggs › Milk". */
export function categoryParts(path: string[]): { name: string; above: string } {
  return { name: path.at(-1) ?? '', above: path.slice(0, -1).join(' › ') };
}

/** Field names of the backend -> the words staff see. */
function missingName({ field, message }: ProductListItem['missing'][number]): string {
  if (field.startsWith('pack_sizes.') && field.endsWith('.mrp_paise')) return 'MRP';
  const known: Record<string, string> = {
    brand_id: 'brand',
    tax_class_id: 'tax class',
    images: 'image',
    pack_sizes: 'pack size',
    no_prescription_needed: 'prescription check'
  };
  if (known[field]) return known[field];
  if (field.startsWith('label.')) return 'label details';
  if (field.startsWith('images.')) return 'image';
  // "Fill in Food type."
  const name = /^Fill in (.+)\.$/.exec(message)?.[1];
  return name ? name.toLowerCase() : 'details';
}

export interface MissingPart {
  name: string;
  /** The first field of this part. */
  field: string;
}

/** What a draft still needs, each thing once. */
export function missingParts(missing: ProductListItem['missing']): MissingPart[] {
  const parts = new Map<string, MissingPart>();
  for (const one of missing) {
    const name = missingName(one);
    if (!parts.has(name)) parts.set(name, { name, field: one.field });
  }
  return [...parts.values()];
}

/** "Missing: MRP, tax class and 2 more". */
export function missingText(missing: ProductListItem['missing']): string {
  const names = missingParts(missing).map(({ name }) => name);
  if (names.length === 0) return 'Ready to be made active';
  const more = names.length - 2;
  if (more <= 1) return `Missing: ${names.join(', ')}`;
  return `Missing: ${names.slice(0, 2).join(', ')} and ${more} more`;
}

/** Why customers don't see an active product. */
export const hiddenBecauseText = (item: Pick<ProductListItem, 'hidden_because'>) => {
  if (item.hidden_because === 'brand') return 'Brand is hidden';
  return item.hidden_because === 'category' ? 'Category is hidden' : null;
};

const packSizes = (n: number) => (n === 1 ? 'its pack size' : `all ${n} pack sizes`);

/** Asked before a product goes off sale. */
export const hideText = (count: number) =>
  `Customers stop seeing ${packSizes(count)} in every city. Orders already placed are not changed. Stock and prices are kept, so you can show it again at any time.`;

export const DELETE_QUESTION =
  "It was never on sale. It leaves this list and can't be brought back. Its SKUs and barcodes are free again.";

/** "Main image, all sizes" or "1 l". */
export function imagePlace({ images, pack_sizes: sizes }: Product, index: number): string {
  const id = images[index]?.pack_size_id;
  const size = sizes.find((one) => one.id === id)?.label;
  if (index === 0) return `Main image, ${size ?? 'all sizes'}`;
  return size ?? 'All sizes';
}
