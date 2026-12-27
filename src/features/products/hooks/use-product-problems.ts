import type { AnyFieldLikeMetaBase } from '@tanstack/react-form';
import { useRef, useState, type RefObject } from 'react';
import type { FormNotice } from '@/features/catalog-masters/shared/hooks/use-save-problems';
import { ApiError } from '@/lib/api/api-error';
import { handleApiError } from '@/lib/api/handle-api-error';
import type { Asked } from '../lib/asked-attributes';
import { focusFirstProblem } from '../lib/focus-field';
import { productHref } from '../lib/paths';
import { formField } from '../lib/server-fields';
import type { ProductFormApi } from './use-product-form';

type FieldName = Parameters<ProductFormApi['setFieldMeta']>[0];
/** The part of the form this needs. */
interface ProblemsForm {
  setFieldMeta(
    field: FieldName,
    update: (meta: AnyFieldLikeMetaBase) => AnyFieldLikeMetaBase
  ): void;
}
interface FieldProblem {
  field: string;
  message: string;
}
interface Duplicate {
  field: string;
  number: string;
  name: string;
}

const list = <T>(value: unknown) => (Array.isArray(value) ? (value as T[]) : []);

/**
 * Shows why a save was refused. Like use-save-problems of the masters, but this form has rows, and
 * answers that the backend names by code.
 */
export function useProductProblems(
  formRef: RefObject<HTMLFormElement | null>,
  /** Link to the product that is there already; default: "Open X". */
  takenLink: (number: string, name: string) => { href: string; label?: string } = (number) => ({
    href: productHref(number)
  })
) {
  const [notice, setNotice] = useState<FormNotice | null>(null);
  /** Fields with a message of the backend. */
  const marked = useRef<FieldName[]>([]);

  const mark = (form: ProblemsForm, field: FieldName, message: string | undefined) =>
    form.setFieldMeta(field, (meta) => ({
      ...meta,
      isTouched: true,
      errorMap: { ...meta?.errorMap, onSubmit: message ? { message } : undefined }
    }));

  /** Call before every submit: the next answer decides again, so old messages must not block it. */
  function clear(form: ProblemsForm) {
    setNotice(null);
    for (const field of marked.current) mark(form, field, undefined);
    marked.current = [];
  }

  function show(form: ProblemsForm, error: unknown, asked: Asked, rows: number[]) {
    if (!(error instanceof ApiError)) return void handleApiError(error, undefined, 'mutation');
    const { code, details, requestId } = error;
    if (code === 'PRODUCT_VERSION_CONFLICT') {
      const by = details.changed_by;
      return setNotice({ kind: 'conflict', by: typeof by === 'string' ? by : null });
    }

    const problems: FieldProblem[] =
      code === 'PRODUCT_INCOMPLETE'
        ? list<FieldProblem>(details.missing)
        : Object.entries(error.fieldErrors).map(([field, [message]]) => ({
            field,
            message: message ?? 'Check this field'
          }));
    if (problems.length === 0 && error.status === 409) {
      return setNotice({ kind: 'problem', text: error.message, requestId });
    }
    // 403 (role changed meanwhile), 5xx...: toast with the request id.
    if (problems.length === 0) return void handleApiError(error, undefined, 'mutation');

    for (const { field, message } of problems) {
      const name = formField(field, asked, rows) as FieldName | null;
      if (name) {
        mark(form, name, message);
        marked.current.push(name);
      } else setNotice({ kind: 'problem', text: message, requestId });
    }
    const [same] = list<Duplicate>(details.duplicates);
    if (same) {
      setNotice({
        kind: 'taken',
        text:
          same.field === 'name'
            ? 'This product may already exist. A new size belongs there as a pack size, not as a new product.'
            : 'Another product has the same code.',
        other: { name: same.name, ...takenLink(same.number, same.name) }
      });
    }
    focusFirstProblem(formRef.current);
  }

  return { notice, clear, show, outdated: notice?.kind === 'conflict' };
}
