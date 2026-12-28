import { revalidateLogic } from '@tanstack/react-form';
import { useRef, useState } from 'react';
import { clearRefusal, refuseField } from '@/features/catalog-masters/shared/lib/refuse-field';
import { focusFirstError } from '@/features/vendor-applications/lib/focus-first-error';
import { toProblem, type Problem } from '@/features/vendor-applications/lib/problems';
import { ApiError } from '@/lib/api/api-error';
import { useAppForm } from '@/lib/form';
import type { GoodsReceipt } from '../../types';
import { useSaveInvoice } from '../api/use-save-invoice';
import {
  invoiceSchema,
  invoiceToInput,
  toInvoiceBody,
  type InvoiceInput
} from '../schemas/invoice';

const FIELDS = {
  invoice_number: 'number',
  invoice_date: 'date',
  invoice_total_paise: 'total'
} as const satisfies Record<string, keyof InvoiceInput>;

/**
 * The paper of the driver. It saves by itself when a field is left and number and date are there;
 * `submit` also says what is missing.
 */
export function useInvoiceForm(receipt: GoodsReceipt, receiptKey: string, onClosed: () => void) {
  const formRef = useRef<HTMLFormElement>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [start] = useState(() => invoiceToInput(receipt));
  const saved = useRef(JSON.stringify(start));
  const last = useRef(Promise.resolve(true));
  const save = useSaveInvoice(receiptKey);
  const form = useAppForm({
    defaultValues: start,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: invoiceSchema },
    // Leaving one of the fields is enough; there is no button to forget.
    listeners: { onBlur: onLeave },
    onSubmitInvalid: () => focusFirstError(formRef.current)
  });

  /** One after the other, so an older save never overtakes a newer one. */
  function send(input: InvoiceInput): Promise<boolean> {
    last.current = last.current.then(() => store(input));
    return last.current;
  }

  async function store(input: InvoiceInput): Promise<boolean> {
    if (JSON.stringify(input) === saved.current) return true;
    setProblem(null);
    for (const field of Object.values(FIELDS)) clearRefusal(form, field);
    try {
      await save.mutateAsync(toInvoiceBody(input));
      saved.current = JSON.stringify(input);
      return true;
    } catch (error) {
      if (error instanceof ApiError && error.code === 'RECEIPT_NOT_COUNTING') {
        onClosed();
        return false;
      }
      if (error instanceof ApiError && error.code === 'INVOICE_EXISTS') {
        refuseField(form, 'number', error.message);
        return false;
      }
      const refused = error instanceof ApiError ? Object.entries(error.fieldErrors) : [];
      for (const [name, [text]] of refused) {
        const field = FIELDS[name as keyof typeof FIELDS];
        if (field && text) refuseField(form, field, text);
      }
      if (refused.length === 0) {
        setProblem(toProblem(error, 'The invoice was not saved. Try again.'));
      }
      return false;
    }
  }

  function onLeave() {
    const input = form.state.values;
    if (invoiceSchema.safeParse(input).success) void send(input);
  }

  return {
    form,
    formRef,
    problem,
    saving: save.isPending,
    onLeave,
    submit: async () => {
      await form.handleSubmit();
      return form.state.isValid && (await send(form.state.values));
    }
  };
}
