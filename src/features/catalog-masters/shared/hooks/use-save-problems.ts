import { useState, type RefObject } from 'react';
import type { AnyFieldLikeMeta, AnyFieldLikeMetaBase } from '@tanstack/react-form';
import { focusFirstError } from '@/features/vendor-applications/lib/focus-first-error';
import { ApiError } from '@/lib/api/api-error';
import { handleApiError } from '@/lib/api/handle-api-error';

export type FormNotice =
  /** A name or code is in use; `other` is the record that has it, when we know it. */
  | { kind: 'taken'; text: string; other?: { name: string; href: string; label?: string } }
  /** Someone else saved first. Nothing can be saved until the form is loaded again. */
  | { kind: 'conflict'; by: string | null }
  | { kind: 'problem'; text: string; requestId?: string };

/** The part of a TanStack form this needs. */
interface FormMeta<Field extends string> {
  getFieldMeta: (field: Field) => AnyFieldLikeMeta | undefined;
  setFieldMeta: (
    field: Field,
    update: (meta: AnyFieldLikeMetaBase) => AnyFieldLikeMetaBase
  ) => void;
  getFieldValue: (field: Field) => unknown;
  store: { subscribe: (listener: () => void) => { unsubscribe: () => void } };
}

/**
 * Shows why a save was refused, the same way in all four catalog forms: next to a field, in a
 * banner above the form, or (no access, server down) as a toast. The form stays filled.
 */
export function useSaveProblems<Field extends string>({
  formRef,
  fields,
  codes = {}
}: {
  formRef: RefObject<HTMLFormElement | null>;
  /** Backend field name -> form field. "values.3.label" is looked up as "values". */
  fields: Partial<Record<string, Field>>;
  /** 409 code -> the form field its message belongs to; null = in the banner. */
  codes?: Partial<Record<string, Field | null>>;
}) {
  const [notice, setNotice] = useState<FormNotice | null>(null);

  /**
   * Kept under `onServer`: TanStack Form drops an `onSubmit` error as soon as the field loses the focus. The
   * message then vanished before anyone could read it, and the form moved up under the button being clicked.
   */
  const setError = (form: FormMeta<Field>, field: Field, message: string | undefined) =>
    form.setFieldMeta(field, (meta) => ({
      ...meta,
      isTouched: true,
      errorMap: { ...meta.errorMap, onServer: message ? { message } : undefined }
    }));

  /** The message stays until the refused value is changed. */
  function refuse(form: FormMeta<Field>, field: Field, message: string) {
    const refused = form.getFieldValue(field);
    setError(form, field, message);
    const values = form.store.subscribe(() => {
      if (form.getFieldValue(field) === refused) return;
      values.unsubscribe();
      setError(form, field, undefined);
    });
  }

  /** Call before every submit: the next answer decides again, so old errors must not block it. */
  function clear(form: FormMeta<Field>) {
    setNotice(null);
    for (const field of new Set([...Object.values(fields), ...Object.values(codes)])) {
      if (field && form.getFieldMeta(field)?.errorMap.onServer) setError(form, field, undefined);
    }
  }

  function show(form: FormMeta<Field>, error: unknown) {
    if (!(error instanceof ApiError)) return void handleApiError(error, undefined, 'mutation');
    if (error.code.endsWith('_VERSION_CONFLICT')) {
      const by = error.details.changed_by;
      return setNotice({ kind: 'conflict', by: typeof by === 'string' ? by : null });
    }
    const fieldErrors = Object.entries(error.fieldErrors);
    if (fieldErrors.length > 0) {
      for (const [name, messages] of fieldErrors) {
        const field = fields[name.split('.')[0]!];
        const text = messages[0] ?? 'Check this field';
        if (field) refuse(form, field, text);
        else setNotice({ kind: 'problem', text, requestId: error.requestId });
      }
      return void focusFirstError(formRef.current);
    }
    const field = codes[error.code];
    if (field) {
      refuse(form, field, error.message);
      return void focusFirstError(formRef.current);
    }
    if (field === null) return setNotice({ kind: 'problem', text: error.message });
    // 403 (role changed meanwhile), 5xx...: toast with the request id.
    return void handleApiError(error, undefined, 'mutation');
  }

  return { notice, setNotice, clear, show, outdated: notice?.kind === 'conflict' };
}
