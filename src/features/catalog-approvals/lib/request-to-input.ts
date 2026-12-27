import type { Attribute } from '@/features/catalog-masters/attributes/types';
import type { CatalogImage } from '@/features/catalog-masters/shared/types';
import { fromSavedAnswers } from '@/features/products/lib/answers';
import { toRupees } from '@/features/products/lib/money';
import {
  emptyProduct,
  MAX_IMAGES,
  newPackSize,
  NO_BRAND_PICKED,
  type ProductInput
} from '@/features/products/schemas/product';
import type { ProductRequest, RequestPhoto } from '../types';

/** A photo of the vendor in the image list of the form. It goes to the library on approval. */
export const photoAsImage = ({ id, file_name, url }: RequestPhoto): CatalogImage => ({
  id,
  file_name,
  alt_text: null,
  status: 'ready',
  sizes: { thumb: url, card: url, full: url }
});

/** The product form filled in with what the vendor sent. The status is always Active. */
export function requestToInput(request: ProductRequest, attributes: Attribute[]): ProductInput {
  const empty = emptyProduct();
  const { brand, unbranded, label } = request;
  const packSizeAnswers = new Set(
    attributes.filter((one) => one.belongs_to === 'pack_size').map(({ id }) => id)
  );
  return {
    ...empty,
    productName: request.name,
    // A hidden brand can be kept, not picked: the backend decides.
    brand: brand ? { id: brand.id, name: brand.name } : unbranded ? NO_BRAND_PICKED : null,
    category: request.category.id,
    productStatus: 'active',
    soldAs: request.sold_as,
    packSizes: request.sizes.map(({ id, size, unit, mrp_paise: mrp, barcode }) => ({
      ...newPackSize(),
      requestSizeId: id,
      size: String(size),
      unit,
      mrp: toRupees(mrp),
      barcode: barcode ?? ''
    })),
    images: request.photos
      .slice(0, MAX_IMAGES)
      .map((photo) => ({ image: photoAsImage(photo), packSizeKey: null, altText: '' })),
    answers: fromSavedAnswers(
      request.attributes.filter(({ attribute_id: id }) => !packSizeAnswers.has(id))
    ),
    label: {
      ...empty.label,
      maker: label.maker ?? '',
      care: label.care ?? '',
      fssai: label.fssai ?? '',
      ingredients: label.ingredients ?? ''
    }
  };
}
