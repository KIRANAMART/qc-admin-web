import { z } from 'zod';
import type { components } from '@kiranamart/api-admin';
import { CATALOG_STATUSES } from '../../shared/lib/format';
import { catalogName } from '../../shared/lib/name-rule';
import type { CatalogImage, CatalogStatus } from '../../shared/types';
import { PRICE_RULES } from '../lib/price-rule';
import type { Brand, PriceRule } from '../types';

const isPercent = (value: number | undefined) =>
  value !== undefined && Number.isInteger(value) && value >= 1 && value <= 90;

/** CAT-W1.2 add / edit brand, one schema for both (same rules as the backend). */
export const brandSchema = z
  .object({
    name: catalogName(60),
    priceRule: z.enum(PRICE_RULES),
    maxDiscount: z.number().optional(),
    registered: z.boolean(),
    status: z.enum(CATALOG_STATUSES),
    logo: z.custom<CatalogImage | null>()
  })
  .refine((input) => input.priceRule !== 'max_discount' || isPercent(input.maxDiscount), {
    path: ['maxDiscount'],
    message: 'Enter a whole number, 1 to 90',
    // Also while the name is wrong, so all messages come at once.
    when: () => true
  });

export interface BrandInput {
  name: string;
  priceRule: PriceRule;
  /** Percent below MRP; only sent with the rule max_discount. */
  maxDiscount?: number;
  registered: boolean;
  status: CatalogStatus;
  logo: CatalogImage | null;
}

export const emptyBrand: BrandInput = {
  name: '',
  priceRule: 'up_to_mrp',
  maxDiscount: undefined,
  registered: false,
  status: 'active',
  logo: null
};

export const brandToInput = (brand: Brand): BrandInput => ({
  name: brand.name,
  priceRule: brand.price_rule,
  maxDiscount: brand.max_discount_percent ?? undefined,
  registered: brand.registered,
  status: brand.status,
  logo: brand.image
});

/** The fields create and update share. */
export const toBrandBody = (
  input: BrandInput
): Required<components['schemas']['CreateBrandRequest']> => ({
  name: input.name.trim(),
  price_rule: input.priceRule,
  max_discount_percent: input.priceRule === 'max_discount' ? (input.maxDiscount ?? null) : null,
  registered: input.registered,
  status: input.status,
  image_id: input.logo?.id ?? null
});

/** Backend field names -> form field names, for validation errors. */
export const SERVER_FIELDS: Partial<Record<string, keyof BrandInput>> = {
  name: 'name',
  price_rule: 'priceRule',
  max_discount_percent: 'maxDiscount',
  registered: 'registered',
  status: 'status',
  image_id: 'logo'
};
