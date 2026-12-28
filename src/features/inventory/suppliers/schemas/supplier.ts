import { z } from 'zod';
import { readRupees } from '@/features/pricing/shared/schemas/rupees';
import { toRupees } from '@/features/products/lib/money';
import type { Supplier, SupplierBody, SupplyGroup } from '../../types';
import { cleanGstin, gstinProblem } from '../lib/gstin';
import { SUPPLY_GROUPS } from '../lib/supplier-text';

/** Same rules as the backend's SaveSupplierRequest. Texts, as they are typed. */
export interface SupplierInput {
  name: string;
  legalName: string;
  registered: 'yes' | 'no';
  gstin: string;
  sells: SupplyGroup[];
  fssaiNumber: string;
  fssaiUntil: string;
  drugNumber: string;
  drugUntil: string;
  contactName: string;
  mobile: string;
  email: string;
  address: string;
  cityName: string;
  pincode: string;
  paymentDays: string;
  leadDays: string;
  minOrder: string;
  cityIds: string[];
}

export const MAX_LEAD_DAYS = 30;

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const digits = (text: string) => text.replace(/\s/g, '');

const personOrShop = z
  .string()
  .trim()
  .max(80)
  .refine((text) => text.length >= 2, {
    error: ({ input }) => (input === '' ? 'Write a name' : 'At least 2 letters')
  });

export const supplierSchema = z
  .object({
    name: personOrShop,
    legalName: z.string().trim().max(120),
    registered: z.enum(['yes', 'no']),
    gstin: z.string(),
    sells: z.array(z.enum(SUPPLY_GROUPS)).min(1, 'Tick at least one'),
    fssaiNumber: z.string(),
    fssaiUntil: z.string(),
    drugNumber: z.string().trim().max(60),
    drugUntil: z.string(),
    contactName: personOrShop,
    mobile: z
      .string()
      .refine((text) => digits(text).length === 10, '10 numbers')
      .refine((text) => /^[6-9]\d{9}$/.test(digits(text)), 'A mobile number starts with 6 to 9'),
    email: z
      .string()
      .trim()
      .refine((text) => text === '' || z.email().safeParse(text).success, 'Not an email address'),
    address: z.string().trim().max(200),
    cityName: z.string().trim().max(80),
    pincode: z
      .string()
      .refine((text) => digits(text) === '' || /^[1-9]\d{5}$/.test(digits(text)), '6 numbers'),
    paymentDays: z.string(),
    leadDays: z
      .string()
      .refine(
        (text) => /^\d{1,2}$/.test(text.trim()) && Number(text) <= MAX_LEAD_DAYS,
        `Whole number from 0 to ${MAX_LEAD_DAYS}`
      ),
    minOrder: z
      .string()
      .refine((text) => text.trim() === '' || readRupees(text) !== null, 'Rupees, like 2,000'),
    cityIds: z.array(z.string()).min(1, 'Pick at least one city')
  })
  .superRefine((input, ctx) => {
    const wrong = (path: keyof SupplierInput, message: string) =>
      ctx.addIssue({ code: 'custom', path: [path], message });
    const gstin = input.registered === 'yes' ? gstinProblem(input.gstin) : null;
    if (gstin) wrong('gstin', gstin);
    if (input.sells.includes('food')) {
      const number = digits(input.fssaiNumber);
      if (!/^\d{14}$/.test(number)) {
        wrong(
          'fssaiNumber',
          /^\d+$/.test(number) ? `14 numbers, now ${number.length}` : '14 numbers'
        );
      }
      if (!DATE.test(input.fssaiUntil)) wrong('fssaiUntil', 'Choose a date');
    }
    if (input.sells.includes('medicines')) {
      if (input.drugNumber === '') wrong('drugNumber', 'Type the licence number');
      if (!DATE.test(input.drugUntil)) wrong('drugUntil', 'Choose a date');
    }
  });

/** Most suppliers sell food and are registered. */
export const emptySupplier = (cityIds: string[] = []): SupplierInput => ({
  name: '',
  legalName: '',
  registered: 'yes',
  gstin: '',
  sells: ['food'],
  fssaiNumber: '',
  fssaiUntil: '',
  drugNumber: '',
  drugUntil: '',
  contactName: '',
  mobile: '',
  email: '',
  address: '',
  cityName: '',
  pincode: '',
  paymentDays: '0',
  leadDays: '1',
  minOrder: '',
  cityIds
});

/** `ownCities`: staff of one city send only theirs, the others stay as they are. */
export const supplierToInput = (
  supplier: Supplier,
  ownCities: string[] | null = null
): SupplierInput => ({
  name: supplier.name,
  legalName: supplier.legal_name ?? '',
  registered: supplier.gstin ? 'yes' : 'no',
  gstin: supplier.gstin ?? '',
  sells: supplier.sells,
  fssaiNumber: supplier.fssai?.number ?? '',
  fssaiUntil: supplier.fssai?.until ?? '',
  drugNumber: supplier.drug_licence?.number ?? '',
  drugUntil: supplier.drug_licence?.until ?? '',
  contactName: supplier.contact_name,
  mobile: supplier.phone.replace(/^\+91/, ''),
  email: supplier.email ?? '',
  address: supplier.address ?? '',
  cityName: supplier.city_name ?? '',
  pincode: supplier.pincode ?? '',
  paymentDays: String(supplier.payment_days),
  leadDays: String(supplier.lead_days),
  minOrder: supplier.min_order_paise === null ? '' : toRupees(supplier.min_order_paise),
  cityIds: supplier.cities
    .map(({ id }) => id)
    .filter((id) => ownCities === null || ownCities.includes(id))
});

const orNull = (text: string) => text.trim() || null;

/** A licence is only sent for goods it is for; an unticked group takes its papers along. */
export function toSupplierBody(input: SupplierInput): SupplierBody {
  const food = input.sells.includes('food');
  const medicines = input.sells.includes('medicines');
  return {
    name: input.name.trim(),
    legal_name: orNull(input.legalName),
    gstin: input.registered === 'yes' ? cleanGstin(input.gstin) : null,
    sells: SUPPLY_GROUPS.filter((group) => input.sells.includes(group)),
    fssai_number: food ? digits(input.fssaiNumber) : null,
    fssai_until: food ? input.fssaiUntil : null,
    drug_licence_number: medicines ? input.drugNumber.trim() : null,
    drug_licence_until: medicines ? input.drugUntil : null,
    contact_name: input.contactName.trim(),
    phone: `+91${digits(input.mobile)}`,
    email: orNull(input.email)?.toLowerCase() ?? null,
    address: orNull(input.address),
    city_name: orNull(input.cityName),
    pincode: digits(input.pincode) || null,
    // The contract wrongly writes these numbers as texts ('7'); the backend wants numbers.
    payment_days: Number(input.paymentDays) as unknown as SupplierBody['payment_days'],
    lead_days: Number(input.leadDays),
    min_order_paise: readRupees(input.minOrder),
    city_ids: input.cityIds
  };
}

/** Backend field names -> form fields, for refused saves. */
export const SUPPLIER_FIELDS = {
  name: 'name',
  legal_name: 'legalName',
  gstin: 'gstin',
  sells: 'sells',
  fssai_number: 'fssaiNumber',
  fssai_until: 'fssaiUntil',
  drug_licence_number: 'drugNumber',
  drug_licence_until: 'drugUntil',
  contact_name: 'contactName',
  phone: 'mobile',
  email: 'email',
  address: 'address',
  city_name: 'cityName',
  pincode: 'pincode',
  payment_days: 'paymentDays',
  lead_days: 'leadDays',
  min_order_paise: 'minOrder',
  city_ids: 'cityIds'
} as const satisfies Record<string, keyof SupplierInput>;
