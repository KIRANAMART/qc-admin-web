import { z } from 'zod';
import { todayInIst } from '@/features/audit-log/lib/url-state';
import { readRupees } from '@/features/pricing/shared/schemas/rupees';
import { toRupees } from '@/features/products/lib/money';
import { moveDay } from '../../shared/lib/sell-until';
import type { GoodsReceipt, SaveInvoiceBody } from '../../types';

export const INVOICE_NUMBER_MAX = 40;
/** Oldest invoice the backend takes. */
const MAX_AGE_DAYS = 366;

export const firstInvoiceDay = () => moveDay(todayInIst(), -MAX_AGE_DAYS);

export const invoiceSchema = z.object({
  number: z.string().trim().min(1, 'Type the number on the invoice').max(INVOICE_NUMBER_MAX),
  date: z.string().superRefine((date, ctx) => {
    const message =
      date === ''
        ? 'Choose the date on the invoice'
        : date > todayInIst()
          ? 'Not after today'
          : date < firstInvoiceDay()
            ? 'More than a year ago. Check the year'
            : null;
    if (message) ctx.addIssue({ code: 'custom', message });
  }),
  total: z
    .string()
    .refine((text) => text.trim() === '' || !!readRupees(text), 'Type an amount such as 3492.00')
});

export type InvoiceInput = z.infer<typeof invoiceSchema>;

export const invoiceToInput = (
  receipt: Pick<GoodsReceipt, 'invoice_number' | 'invoice_date' | 'invoice_total_paise'>
): InvoiceInput => ({
  number: receipt.invoice_number ?? '',
  date: receipt.invoice_date ?? '',
  total: receipt.invoice_total_paise === null ? '' : toRupees(receipt.invoice_total_paise)
});

export const toInvoiceBody = ({ number, date, total }: InvoiceInput): SaveInvoiceBody => ({
  invoice_number: number.trim(),
  invoice_date: date,
  invoice_total_paise: readRupees(total)
});
