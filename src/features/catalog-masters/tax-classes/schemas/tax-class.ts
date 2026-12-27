import { z } from 'zod';
import type { components } from '@kiranamart/api-admin';
import { catalogName } from '../../shared/lib/name-rule';
import { formatHsn, plainHsn } from '../lib/hsn';
import type { TaxClass } from '../types';

/** CAT-W1.4 add / edit tax class, one schema for both (same rules as the backend). */
export const taxClassSchema = z.object({
  name: catalogName(60),
  hsnCode: z
    .string()
    .refine((code) => /^(\d{4}|\d{6}|\d{8})$/.test(plainHsn(code)), 'Use 4, 6 or 8 digits'),
  gstRate: z.string().min(1, 'Pick a rate'),
  note: z.string().trim().max(120, 'Use up to 120 letters')
});

export interface TaxClassInput {
  name: string;
  hsnCode: string;
  /** Percent as text; empty = not picked yet. */
  gstRate: string;
  note: string;
}

export const emptyTaxClass: TaxClassInput = { name: '', hsnCode: '', gstRate: '', note: '' };

export const taxClassToInput = (taxClass: TaxClass): TaxClassInput => ({
  name: taxClass.name,
  hsnCode: formatHsn(taxClass.hsn_code),
  gstRate: String(taxClass.gst_rate),
  note: taxClass.note ?? ''
});

export const toTaxClassBody = (
  input: TaxClassInput
): components['schemas']['CreateTaxClassRequest'] => ({
  name: input.name.trim(),
  hsn_code: plainHsn(input.hsnCode),
  gst_rate: Number(input.gstRate),
  note: input.note.trim() || null
});

/** Backend field names -> form field names, for validation errors. */
export const SERVER_FIELDS: Partial<Record<string, keyof TaxClassInput>> = {
  name: 'name',
  hsn_code: 'hsnCode',
  gst_rate: 'gstRate',
  note: 'note'
};
