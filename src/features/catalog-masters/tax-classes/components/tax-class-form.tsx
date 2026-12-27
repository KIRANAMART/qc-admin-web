'use client';

import { revalidateLogic } from '@tanstack/react-form';
import { useRef, useState } from 'react';
import { toast } from '@kiranamart/ui-web';
import { ConfirmDialog } from '@/features/stores/components/confirm-dialog';
import { focusFirstError } from '@/features/vendor-applications/lib/focus-first-error';
import { ApiError } from '@/lib/api/api-error';
import { useAppForm } from '@/lib/form';
import { ChoiceCardsField } from '../../shared/components/choice-cards-field';
import { FormNoticeBanner } from '../../shared/components/form-notice';
import { PanelActions } from '../../shared/components/panel-actions';
import { UsedByCard } from '../../shared/components/used-by-card';
import { usePanelGuard } from '../../shared/hooks/use-panel-guard';
import { useSaveProblems } from '../../shared/hooks/use-save-problems';
import { findTaken } from '../../shared/lib/find-taken';
import { productsCount } from '../../shared/lib/format';
import { leaveGuard } from '../../shared/lib/leave-guard';
import { searchTaxClasses } from '../api/search-tax-classes';
import { useCreateTaxClass } from '../api/use-create-tax-class';
import { useUpdateTaxClass } from '../api/use-update-tax-class';
import { formatHsn, plainHsn } from '../lib/hsn';
import { taxClassHref } from '../lib/url-state';
import {
  emptyTaxClass,
  SERVER_FIELDS,
  taxClassSchema,
  taxClassToInput,
  type TaxClassInput
} from '../schemas/tax-class';
import type { TaxClass } from '../types';

/** Add and edit share this one form (CAT-W1.4). Pass `taxClass` to edit or only look at it. */
export function TaxClassForm({
  taxClass,
  rates,
  readOnly = false,
  canViewHistory = false,
  onReload,
  onSaved,
  onClose
}: {
  taxClass?: TaxClass;
  /** GST rates from the server settings, in percent. */
  rates: number[];
  readOnly?: boolean;
  canViewHistory?: boolean;
  onReload?: () => void;
  /** The product form picks the new class at once (KAN-375). */
  onSaved?: (taxClass: TaxClass) => void;
  onClose: () => void;
}) {
  const create = useCreateTaxClass();
  const update = useUpdateTaxClass();
  const saving = create.isPending || update.isPending;
  const formRef = useRef<HTMLFormElement>(null);
  /** Values that wait for a yes, because products use this class. */
  const [toConfirm, setToConfirm] = useState<TaxClassInput | null>(null);
  const problems = useSaveProblems<keyof TaxClassInput>({ formRef, fields: SERVER_FIELDS });
  const locked = readOnly || saving || problems.outdated;

  const [defaultValues] = useState(() => (taxClass ? taxClassToInput(taxClass) : emptyTaxClass));
  const form = useAppForm({
    defaultValues,
    // Checked on submit, then on every change.
    validationLogic: revalidateLogic(),
    validators: { onDynamic: taxClassSchema },
    onSubmitInvalid: () => focusFirstError(formRef.current),
    onSubmit: async ({ value }) => {
      const changesTax =
        taxClass !== undefined &&
        (value.gstRate !== String(taxClass.gst_rate) ||
          plainHsn(value.hsnCode) !== taxClass.hsn_code);
      if (changesTax && taxClass.products > 0) setToConfirm(value);
      else await send(value);
    }
  });
  const { mayLeave, guardLink } = leaveGuard(() => form.state.isDefaultValue);
  usePanelGuard(() => !form.state.isSubmitting && mayLeave());

  async function send(input: TaxClassInput) {
    try {
      const saved = taxClass
        ? await update.mutateAsync({ taxClass, input })
        : await create.mutateAsync(input);
      toast.success(taxClass ? 'Changes saved' : `${saved.name} added`);
      onSaved?.(saved);
      onClose();
    } catch (error) {
      setToConfirm(null);
      problems.show(form, error);
      if (!(error instanceof ApiError)) return;
      const { hsn_code: code, name } = error.fieldErrors;
      const sameCode = await findTaken(code, /is already there: (.+)\.$/, searchTaxClasses);
      const other =
        sameCode ?? (await findTaken(name, /tax class called (.+)\.$/, searchTaxClasses));
      if (other) {
        problems.setNotice({
          kind: 'taken',
          text: sameCode
            ? `Use the class ${other.name} instead.`
            : `${other.name} is already in the list.`,
          other: { name: other.name, href: taxClassHref(other.id) }
        });
      }
    }
  }

  // A saved rate that is no longer in the settings stays visible.
  const choices = [...new Set([...rates, ...(taxClass ? [taxClass.gst_rate] : [])])].toSorted(
    (a, b) => a - b
  );

  return (
    <>
      <form
        ref={formRef}
        noValidate
        aria-label={taxClass ? taxClass.name : 'Add tax class'}
        className='flex flex-1 flex-col gap-5'
        onSubmit={(e) => {
          e.preventDefault();
          problems.clear(form);
          void form.handleSubmit();
        }}
      >
        {problems.notice && (
          <FormNoticeBanner
            notice={problems.notice}
            what='tax class'
            onOpenOther={guardLink}
            onReload={() => mayLeave() && onReload?.()}
          />
        )}
        {/* A disabled fieldset locks every input inside it. */}
        <fieldset disabled={locked} className='flex min-w-0 flex-col gap-5'>
          <form.AppField
            name='name'
            children={(field) => (
              <field.TextField
                label='Name'
                required
                autoFocus={!readOnly}
                autoComplete='off'
                maxLength={60}
                placeholder='e.g. Biscuits'
                description='For staff, shown in the product form'
              />
            )}
          />
          <form.AppField
            name='hsnCode'
            children={(field) => (
              <field.TextField
                label='HSN code'
                required
                inputMode='numeric'
                autoComplete='off'
                maxLength={11}
                placeholder='e.g. 1905'
                description='4, 6 or 8 digits. Printed on the invoice'
              />
            )}
          />
          <form.AppField
            name='gstRate'
            children={() => (
              <ChoiceCardsField
                legend='GST rate'
                required
                options={choices.map((rate) => ({ value: String(rate), title: `${rate}%` }))}
                disabled={locked}
                description='Inside the state it is split in two halves, CGST and SGST'
                className='grid-cols-2 sm:grid-cols-4'
              />
            )}
          />
          <form.AppField
            name='note'
            children={(field) => (
              <field.TextField
                label='Note (optional)'
                autoComplete='off'
                maxLength={120}
                placeholder='e.g. Checked with our CA, 10 Dec'
                description='For staff only'
              />
            )}
          />
        </fieldset>
        {taxClass && (
          <UsedByCard
            title='Used by'
            rows={[['Products', taxClass.products.toLocaleString('en-IN')]]}
            record={taxClass}
            canViewHistory={canViewHistory}
            onLeave={guardLink}
          />
        )}
        <form.Subscribe selector={(state) => state.isDefaultValue}>
          {(unchanged) => (
            <PanelActions
              label={taxClass ? 'Save changes' : 'Create tax class'}
              savingLabel={taxClass ? 'Saving…' : 'Creating…'}
              saving={saving}
              disabled={locked || (taxClass !== undefined && unchanged)}
              readOnly={readOnly}
              onCancel={() => mayLeave() && onClose()}
            />
          )}
        </form.Subscribe>
      </form>
      {taxClass && toConfirm && (
        <TaxChangeDialog
          taxClass={taxClass}
          input={toConfirm}
          saving={saving}
          onConfirm={() => void send(toConfirm)}
          onCancel={() => setToConfirm(null)}
        />
      )}
    </>
  );
}

/** A new rate or HSN code counts for every product of the class at once. */
function TaxChangeDialog({
  taxClass,
  input,
  saving,
  onConfirm,
  onCancel
}: {
  taxClass: TaxClass;
  input: TaxClassInput;
  saving: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const from = taxClass.gst_rate;
  const to = Number(input.gstRate);
  const newRate = from !== to;
  const newCode = plainHsn(input.hsnCode) !== taxClass.hsn_code;
  const code = formatHsn(plainHsn(input.hsnCode));
  return (
    <ConfirmDialog
      open
      title={
        newRate
          ? `Change GST from ${from}% to ${to}%?`
          : `Change the HSN code from ${formatHsn(taxClass.hsn_code)} to ${code}?`
      }
      confirmLabel={newRate ? `Change to ${to}%` : 'Change HSN code'}
      saving={saving}
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      <span className='block'>
        This changes {productsCount(taxClass.products)} for every new order, straight away.
      </span>
      {newRate && (
        <span className='mt-2 block'>
          Prices for customers stay the same, because they include GST. Our share gets{' '}
          {to > from ? 'smaller' : 'bigger'}.
        </span>
      )}
      {newRate && newCode && <span className='mt-2 block'>The HSN code changes to {code}.</span>}
      <span className='mt-2 block'>
        Orders already placed keep {newRate ? `${from}%` : 'the old code'}, also on refunds.
      </span>
      <strong className='mt-2 block'>Check with your CA before you save.</strong>
    </ConfirmDialog>
  );
}
