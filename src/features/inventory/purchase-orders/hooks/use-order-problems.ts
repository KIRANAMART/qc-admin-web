import type { RefObject } from 'react';
import { useSaveProblems } from '@/features/catalog-masters/shared/hooks/use-save-problems';
import { refuseField, type FormMeta } from '@/features/catalog-masters/shared/lib/refuse-field';
import { focusFirstError } from '@/features/vendor-applications/lib/focus-first-error';
import { ApiError } from '@/lib/api/api-error';
import { purchaseOrderHref } from '../../shared/lib/paths';
import { ORDER_FIELDS, type OrderInput } from '../schemas/order';

interface Found {
  field: string;
  message: string;
}
const isFound = (value: unknown): value is Found =>
  typeof value === 'object' && value !== null && 'field' in value && 'message' in value;

/** Shows why an order was not saved or sent: next to a field, or above the form. */
export function useOrderProblems(formRef: RefObject<HTMLFormElement | null>) {
  const problems = useSaveProblems<keyof OrderInput>({ formRef, fields: ORDER_FIELDS });

  function show(form: FormMeta<keyof OrderInput>, error: unknown, number?: string) {
    if (!(error instanceof ApiError)) return problems.show(form, error);
    if (error.code === 'PURCHASE_ORDER_NOT_DRAFT') {
      return problems.setNotice({
        kind: 'taken',
        text: error.message,
        other: number
          ? { name: number, href: purchaseOrderHref(number), label: 'Open the order' }
          : undefined
      });
    }
    if (error.code === 'PURCHASE_ORDER_NOT_READY' && Array.isArray(error.details.problems)) {
      for (const { field, message } of error.details.problems.filter(isFound)) {
        const name = ORDER_FIELDS[field.split('.')[0] as keyof typeof ORDER_FIELDS];
        if (name) refuseField(form, name, message);
      }
      return void focusFirstError(formRef.current);
    }
    // Says itself what to do, also when the email could not be sent (502).
    if (error.code.startsWith('PURCHASE_ORDER_') && !error.code.endsWith('_VERSION_CONFLICT')) {
      return problems.setNotice({
        kind: 'problem',
        text: error.message,
        requestId: error.requestId
      });
    }
    if (error.isRetryable) {
      return problems.setNotice({
        kind: 'problem',
        text: 'The order was not saved. Try again.',
        requestId: error.requestId
      });
    }
    problems.show(form, error);
  }

  return { ...problems, show };
}
