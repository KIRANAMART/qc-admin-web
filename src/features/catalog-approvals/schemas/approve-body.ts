import type { Asked } from '@/features/products/lib/asked-attributes';
import type { ProductInput } from '@/features/products/schemas/product';
import { sentRows, toProductBody } from '@/features/products/schemas/product-body';
import type { ApproveBody } from '../types';

/** The product form for POST .../approve: without a status, and each row says which sent size it is. */
export function toApproveBody(input: ProductInput, asked: Asked): ApproveBody {
  const { status: _always_active, pack_sizes: packSizes, ...body } = toProductBody(input, asked);
  const rows = sentRows(input).map((index) => input.packSizes[index]!);
  return {
    ...body,
    pack_sizes: packSizes.map((packSize, index) => ({
      ...packSize,
      request_size_id: rows[index]!.requestSizeId ?? null
    }))
  };
}
