import { z } from 'zod';
import type { Product } from '@/features/products/types';
import { matchSize } from '../lib/compare';
import type { MergeBody, ProductRequest } from '../types';

/** The choice "Add as a new size"; the others are pack size ids. */
export const NEW_SIZE = 'new';

export interface MergeRequestInput {
  /** One per size the vendor sent, in that order. Empty until something is picked. */
  choices: { requestSizeId: string; packSize: string }[];
  addPhotos: boolean;
}

export const mergeRequestSchema = z
  .object({
    choices: z.array(
      z.object({
        requestSizeId: z.string(),
        packSize: z.string().min(1, 'Pick the same size, or Add as a new size')
      })
    ),
    addPhotos: z.boolean()
  })
  .superRefine(({ choices }, context) => {
    const picked = new Set<string>();
    choices.forEach(({ packSize }, index) => {
      if (packSize === '' || packSize === NEW_SIZE) return;
      if (picked.has(packSize)) {
        context.addIssue({
          code: 'custom',
          path: ['choices', index, 'packSize'],
          message: 'Picked for another size already'
        });
      }
      picked.add(packSize);
    });
  });

/** A size that is there already is filled in. What is not found stays open: the reviewer decides. */
export function mergeDefaults(request: ProductRequest, product: Product): MergeRequestInput {
  const taken = new Set<string>();
  return {
    choices: request.sizes.map((sent) => {
      const match = matchSize(sent, product);
      const packSize = match && !taken.has(match.packSizeId) ? match.packSizeId : '';
      taken.add(packSize);
      return { requestSizeId: sent.id, packSize };
    }),
    addPhotos: false
  };
}

export const toMergeBody = (
  productId: string,
  { choices, addPhotos }: MergeRequestInput
): MergeBody => ({
  product_id: productId,
  sizes: choices.map(({ requestSizeId, packSize }) => ({
    request_size_id: requestSizeId,
    pack_size_id: packSize === NEW_SIZE ? null : packSize
  })),
  add_photos: addPhotos
});
