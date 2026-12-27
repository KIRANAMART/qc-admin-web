import type { Asked } from './asked-attributes';

const PLAIN: Record<string, string> = {
  name: 'productName',
  brand_id: 'brand',
  unbranded: 'brand',
  category_id: 'category',
  tax_class_id: 'taxClass',
  description: 'description',
  sold_as: 'soldAs',
  status: 'productStatus',
  no_prescription_needed: 'noPrescription',
  pack_sizes: 'packSizes',
  images: 'images',
  label: 'label.maker'
};
const PACK_FIELDS: Record<string, string> = {
  size: 'size',
  unit: 'size',
  mrp_paise: 'mrp',
  sku: 'sku',
  barcode: 'barcode',
  status: 'status'
};
const LABEL_FIELDS = ['role', 'maker', 'care', 'importer', 'fssai', 'ingredients', 'nutrition'];

/**
 * The form field a backend field belongs to: "pack_sizes.1.mrp_paise" -> "packSizes[1].mrp". Null
 * when the form has none. `rows` are the places of the rows that were sent.
 */
export function formField(field: string, asked: Asked, rows: number[]): string | null {
  const [first = '', second, third, fourth] = field.split('.');
  if (second === undefined) return PLAIN[first] ?? null;
  switch (first) {
    case 'images':
      return 'images';
    case 'label':
      return LABEL_FIELDS.includes(second) ? `label.${second}` : null;
    case 'attributes': {
      const attribute = asked.product.find(({ code }) => code === second);
      return attribute ? `answers.${attribute.id}` : null;
    }
    case 'pack_sizes': {
      const row = rows[Number(second)];
      if (row === undefined) return 'packSizes';
      if (third === 'attributes') {
        const attribute = asked.packSize.find(({ code }) => code === fourth);
        return attribute ? `packSizes[${row}].answers.${attribute.id}` : 'packSizes';
      }
      const name = PACK_FIELDS[third ?? ''];
      return name ? `packSizes[${row}].${name}` : 'packSizes';
    }
    default:
      return null;
  }
}
