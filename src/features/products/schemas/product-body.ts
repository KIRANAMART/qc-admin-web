import { toAnswerBody } from '../lib/answers';
import type { Asked } from '../lib/asked-attributes';
import { toPaise } from '../lib/money';
import type { ProductBody } from '../types';
import { cleanCode, isEmptyRow, type ProductInput } from './product';

const textOrNull = (text: string) => text.trim() || null;

/** Places of the rows that are sent; the backend counts without the empty ones. */
export const sentRows = ({ packSizes }: ProductInput): number[] =>
  packSizes.flatMap((row, index) => (isEmptyRow(row) ? [] : [index]));

/** The form as the backend wants it. Every field is there, so PATCH never empties one by accident. */
export function toProductBody(input: ProductInput, asked: Asked) {
  const rows = sentRows(input).map((index) => input.packSizes[index]!);
  const loose = input.soldAs === 'loose';
  const { label } = input;
  return {
    name: input.productName.trim(),
    brand_id: input.brand?.id || null,
    unbranded: input.brand?.id === '',
    category_id: input.category,
    tax_class_id: input.taxClass?.id ?? null,
    description: textOrNull(input.description),
    sold_as: input.soldAs,
    status: input.productStatus,
    no_prescription_needed: asked.medicine && input.noPrescription,
    label: loose
      ? null
      : {
          role: label.role,
          maker: textOrNull(label.maker),
          care: textOrNull(label.care),
          importer: textOrNull(label.importer),
          fssai: textOrNull(label.fssai),
          ingredients: textOrNull(label.ingredients),
          nutrition: textOrNull(label.nutrition)
        },
    pack_sizes: rows.map((row) => ({
      ...(row.id && { id: row.id }),
      size: Number(row.size),
      unit: row.unit,
      mrp_paise: row.mrp.trim() === '' ? null : toPaise(row.mrp),
      sku: cleanCode(row.sku),
      barcode: loose ? null : cleanCode(row.barcode),
      status: row.status,
      attributes: toAnswerBody(row.answers, asked.packSize)
    })),
    attributes: toAnswerBody(input.answers, asked.product),
    images: input.images.map(({ image, packSizeKey, altText }) => {
      const place = rows.findIndex(({ key }) => key === packSizeKey);
      return {
        image_id: image.id,
        pack_size_index: place === -1 ? null : place,
        alt_text: textOrNull(altText)
      };
    })
  } satisfies ProductBody;
}
