import type { AnyFieldLikeMeta, AnyFieldLikeMetaBase } from '@tanstack/react-form';

/** The part of a TanStack form this needs. */
export interface FormMeta<Field extends string> {
  getFieldMeta: (field: Field) => AnyFieldLikeMeta | undefined;
  setFieldMeta: (
    field: Field,
    update: (meta: AnyFieldLikeMetaBase) => AnyFieldLikeMetaBase
  ) => void;
  getFieldValue: (field: Field) => unknown;
  store: { subscribe: (listener: () => void) => { unsubscribe: () => void } };
}

/**
 * Kept under `onServer`: TanStack Form drops an `onSubmit` error as soon as the field loses the focus. The
 * message then vanished before anyone could read it, and the form moved up under the button being clicked.
 */
function setError<Field extends string>(form: FormMeta<Field>, field: Field, message?: string) {
  form.setFieldMeta(field, (meta) => ({
    ...meta,
    isTouched: true,
    errorMap: { ...meta?.errorMap, onServer: message ? { message } : undefined }
  }));
}

/** Shows why the backend refused a field. The message stays until the refused value is changed. */
export function refuseField<Field extends string>(
  form: FormMeta<Field>,
  field: Field,
  message: string
) {
  const refused = form.getFieldValue(field);
  setError(form, field, message);
  const values = form.store.subscribe(() => {
    if (form.getFieldValue(field) === refused) return;
    values.unsubscribe();
    clearRefusal(form, field);
  });
}

/** Call before every submit: the next answer decides again, so an old message must not block it. */
export function clearRefusal<Field extends string>(form: FormMeta<Field>, field: Field) {
  if (form.getFieldMeta(field)?.errorMap.onServer) setError(form, field);
}
