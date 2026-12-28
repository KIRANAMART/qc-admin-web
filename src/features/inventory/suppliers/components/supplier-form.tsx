'use client';

import { revalidateLogic, useSelector } from '@tanstack/react-form';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { Button, toast } from '@kiranamart/ui-web';
import { FormNoticeBanner } from '@/features/catalog-masters/shared/components/form-notice';
import { useLeaveQuestion } from '@/features/catalog-masters/shared/hooks/use-leave-question';
import { useSaveProblems } from '@/features/catalog-masters/shared/hooks/use-save-problems';
import { refuseField } from '@/features/catalog-masters/shared/lib/refuse-field';
import { focusFirstError } from '@/features/vendor-applications/lib/focus-first-error';
import { ApiError } from '@/lib/api/api-error';
import { useAppForm } from '@/lib/form';
import { orderFromSupplierHref, supplierHref, SUPPLIERS_PATH } from '../../shared/lib/paths';
import type { BuyingAbilities, Supplier } from '../../types';
import { useCreateSupplier } from '../api/use-create-supplier';
import { useUpdateSupplier } from '../api/use-update-supplier';
import {
  emptySupplier,
  SUPPLIER_FIELDS,
  supplierSchema,
  supplierToInput,
  toSupplierBody,
  type SupplierInput
} from '../schemas/supplier';
import { BusinessSection } from './business-section';
import { BuyingSection } from './buying-section';
import { ContactSection } from './contact-section';
import { SellsSection } from './sells-section';

/** Add and edit share this one form (INV-W2.1). Pass `supplier` to edit. */
export function SupplierForm({
  supplier,
  cities,
  abilities,
  onReload
}: {
  supplier?: Supplier;
  /** Cities this person looks after. */
  cities: { id: string; name: string }[];
  abilities: BuyingAbilities;
  onReload?: () => void;
}) {
  const router = useRouter();
  const create = useCreateSupplier();
  const update = useUpdateSupplier();
  const saving = create.isPending || update.isPending;
  const done = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const problems = useSaveProblems<keyof SupplierInput>({ formRef, fields: SUPPLIER_FIELDS });
  const own = cities.map(({ id }) => id);
  const [defaultValues] = useState(() =>
    supplier ? supplierToInput(supplier, own) : emptySupplier(own.length === 1 ? own : [])
  );
  const form = useAppForm({
    defaultValues,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: supplierSchema },
    onSubmitInvalid: () => focusFirstError(formRef.current),
    onSubmit: ({ value }) => send(value)
  });
  const wrong = useSelector(form.store, (state) => state.submissionAttempts > 0 && !state.isValid);
  const { leave, question } = useLeaveQuestion({
    isDirty: () => !done.current && !saving && !form.state.isDefaultValue,
    children: supplier ? `Your changes to ${supplier.name} are lost.` : 'The supplier is not added.'
  });
  const disabled = saving || problems.outdated;
  const otherCities = (supplier?.cities ?? [])
    .filter(({ id }) => !own.includes(id))
    .map(({ name }) => name);

  async function send(input: SupplierInput) {
    const body = toSupplierBody(input);
    try {
      const saved = supplier
        ? await update.mutateAsync({
            id: supplier.id,
            body: { ...body, version: supplier.version }
          })
        : await create.mutateAsync(body);
      done.current = true;
      if (supplier) toast.success(`${saved.name} is saved`);
      else {
        toast.success(`${saved.name} is added`, {
          action: abilities.canCreateOrders
            ? { label: 'New order', onClick: () => router.push(orderFromSupplierHref(saved.id)) }
            : undefined
        });
      }
      router.push(supplier ? supplierHref(saved.id) : SUPPLIERS_PATH);
    } catch (error) {
      refused(error);
    }
  }

  function refused(error: unknown) {
    if (error instanceof ApiError) {
      if (error.isRetryable) {
        return problems.setNotice({
          kind: 'problem',
          text: 'The supplier was not saved. Try again.',
          requestId: error.requestId
        });
      }
      const other = error.details.supplier;
      if (error.code === 'SUPPLIER_EXISTS' && isSupplier(other)) {
        refuseField(form, 'gstin', `${other.name} (${other.number}) has this GSTIN`);
        problems.setNotice({
          kind: 'taken',
          text: `This supplier is there already: ${other.name}, ${other.number}.`,
          other: { name: other.name, href: supplierHref(other.id), label: 'Open it' }
        });
        return void focusFirstError(formRef.current);
      }
    }
    problems.show(form, error);
  }

  return (
    <form.AppForm>
      <form
        ref={formRef}
        noValidate
        aria-label={supplier ? `Supplier ${supplier.name}` : 'New supplier'}
        className='flex max-w-4xl flex-col gap-4'
        onSubmit={(e) => {
          e.preventDefault();
          problems.clear(form);
          void form.handleSubmit();
        }}
      >
        {problems.notice && (
          <FormNoticeBanner
            notice={problems.notice}
            what='supplier'
            onOpenOther={() => {}}
            onReload={() => onReload?.()}
          />
        )}
        <BusinessSection disabled={disabled} />
        <SellsSection disabled={disabled} />
        <ContactSection disabled={disabled} />
        <BuyingSection cities={cities} otherCities={otherCities} disabled={disabled} />
        <div className='bg-background sticky bottom-0 z-10 flex flex-col gap-3 border-t py-4 md:flex-row md:items-center'>
          <p role='status' className='flex-1 text-sm'>
            {wrong && <strong>Some fields need a correction.</strong>}
          </p>
          <div className='flex gap-3 max-md:flex-row-reverse max-md:justify-end'>
            <Button
              type='button'
              variant='outline'
              disabled={saving}
              onClick={() => leave(supplier ? supplierHref(supplier.id) : SUPPLIERS_PATH)}
            >
              Cancel
            </Button>
            <Button type='submit' loading={saving} disabled={disabled}>
              {saving ? 'Saving…' : supplier ? 'Save' : 'Add supplier'}
            </Button>
          </div>
        </div>
      </form>
      {question}
    </form.AppForm>
  );
}

const isSupplier = (value: unknown): value is Pick<Supplier, 'id' | 'number' | 'name'> =>
  typeof value === 'object' && value !== null && 'id' in value && 'number' in value;
