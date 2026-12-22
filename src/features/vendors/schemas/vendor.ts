import { z } from 'zod';
import type { components } from '@kiranamart/api-admin';
import { DELIVERY_MODES, PRODUCT_LABELS } from '@/features/vendor-applications/lib/labels';
import type { ProductGroup, Vendor } from '../types';

const isProductGroup = (value: string): value is ProductGroup => value in PRODUCT_LABELS;

const SHOP_NAME = 'Enter 2 to 60 letters';

/** VND-W2.3 edit vendor, same rules as the backend's UpdateVendorRequest. */
export const vendorSchema = z.object({
  shopName: z.string().trim().min(2, SHOP_NAME).max(60, SHOP_NAME),
  sells: z.array(z.string().refine(isProductGroup)).min(1, 'Pick at least one'),
  // Mobile, or landline with its area code.
  phone: z
    .string()
    .trim()
    .regex(/^[1-9]\d{9}$/, 'Enter a 10 digit number'),
  email: z
    .string()
    .trim()
    .max(191, 'Use up to 191 letters')
    .refine((value) => z.email().safeParse(value).success, 'Enter a full email address'),
  deliveryMode: z.enum(DELIVERY_MODES)
});

export type VendorInput = z.input<typeof vendorSchema>;

export const vendorToInput = ({ business, contact }: Vendor): VendorInput => ({
  shopName: business.shop_name,
  sells: business.sells,
  phone: contact.phone.replace(/^\+91/, ''),
  email: contact.email ?? '',
  deliveryMode: business.delivery_mode
});

export const toVendorBody = (
  input: VendorInput
): Omit<components['schemas']['UpdateVendorRequest'], 'version'> => ({
  shop_name: input.shopName.trim(),
  sells: input.sells.filter(isProductGroup),
  contact_phone: `+91${input.phone.trim()}`,
  contact_email: input.email.trim().toLowerCase(),
  delivery_mode: input.deliveryMode
});

/** Backend field names -> form field names, for validation errors. */
export const SERVER_FIELD: Partial<Record<string, keyof VendorInput>> = {
  shop_name: 'shopName',
  sells: 'sells',
  contact_phone: 'phone',
  contact_email: 'email',
  delivery_mode: 'deliveryMode'
};
