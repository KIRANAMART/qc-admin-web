'use client';

import { revalidateLogic } from '@tanstack/react-form';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { Button, toast } from '@kiranamart/ui-web';
import { focusFirstError } from '@/features/vendor-applications/lib/focus-first-error';
import { PRODUCT_LABELS, toOptions } from '@/features/vendor-applications/lib/labels';
import { ApiError } from '@/lib/api/api-error';
import { handleApiError } from '@/lib/api/handle-api-error';
import { useAppForm } from '@/lib/form';
import { useUpdateVendor } from '../api/use-update-vendor';
import { openOrdersText } from '../lib/format';
import { vendorHref } from '../lib/paths';
import { SERVER_FIELD, vendorSchema, vendorToInput, type VendorInput } from '../schemas/vendor';
import type { DeliveryMode, Vendor } from '../types';
import { ChangeDeliveryDialog } from './change-delivery-dialog';
import { DeliveryModeField } from './delivery-mode-field';
import { FormSection } from './form-section';
import { LockedDetailsCard } from './locked-details-card';
import { VendorFormNotice, type VendorNotice } from './vendor-form-notice';

const PRODUCTS = toOptions(PRODUCT_LABELS);

/** Only what may change without new documents (VND-W2.3). */
export function VendorForm({ vendor, onReload }: { vendor: Vendor; onReload: () => void }) {
  const router = useRouter();
  const update = useUpdateVendor(vendor);
  const saving = update.isPending;
  const formRef = useRef<HTMLFormElement>(null);
  const [notice, setNotice] = useState<VendorNotice | null>(null);
  const outdated = notice?.kind === 'conflict';
  /** Values that wait for "Change delivery" in the dialog. */
  const [toConfirm, setToConfirm] = useState<VendorInput | null>(null);
  const [defaultValues] = useState(() => vendorToInput(vendor));

  const form = useAppForm({
    defaultValues,
    // Checked on submit, then on every change.
    validationLogic: revalidateLogic(),
    validators: { onDynamic: vendorSchema },
    onSubmitInvalid: () => focusFirstError(formRef.current),
    onSubmit: async ({ value }) => {
      if (value.deliveryMode === defaultValues.deliveryMode) await send(value);
      else setToConfirm(value);
    }
  });

  async function send(value: VendorInput) {
    try {
      const saved = await update.mutateAsync(value);
      toast.success(`${saved.business.shop_name} updated`);
      router.push(vendorHref(saved.id));
    } catch (error) {
      setToConfirm(null);
      showProblem(error);
    }
  }

  function showProblem(error: unknown) {
    if (!(error instanceof ApiError)) return handleApiError(error, undefined, 'mutation');
    if (Object.keys(error.fieldErrors).length > 0) return showFieldErrors(error);
    if (error.code === 'VENDOR_VERSION_CONFLICT') return setNotice({ kind: 'conflict' });
    if (error.code === 'VENDOR_HAS_OPEN_ORDERS') {
      return setNotice({ kind: 'problem', text: error.message });
    }
    // 403 (role changed meanwhile), 5xx...: toast with the request id, the form stays filled.
    return handleApiError(error, undefined, 'mutation');
  }

  function showFieldErrors(error: ApiError) {
    for (const [serverField, messages] of Object.entries(error.fieldErrors)) {
      const field = SERVER_FIELD[serverField.split('.')[0]!];
      const message = messages[0] ?? 'Check this field';
      if (field) setServerError(field, { message });
      else setNotice({ kind: 'problem', text: message, requestId: error.requestId });
    }
    focusFirstError(formRef.current);
  }

  function setServerError(field: keyof VendorInput, error: { message: string } | undefined) {
    form.setFieldMeta(field, (meta) => ({
      ...meta,
      isTouched: true,
      errorMap: { ...meta.errorMap, onSubmit: error }
    }));
  }

  function onSubmit() {
    setNotice(null);
    // The next answer decides again, so an old server error must not block saving.
    for (const field of Object.values(SERVER_FIELD)) {
      if (field && form.getFieldMeta(field)?.errorMap.onSubmit) setServerError(field, undefined);
    }
    void form.handleSubmit();
  }

  const mayLeave = () => form.state.isDefaultValue || window.confirm('Discard changes?');
  const orders = vendor.open_orders;

  return (
    <>
      <form
        ref={formRef}
        noValidate
        aria-label={`Edit ${vendor.business.shop_name}`}
        className='flex max-w-5xl flex-col gap-5'
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
      >
        {notice && <VendorFormNotice notice={notice} onReload={() => mayLeave() && onReload()} />}

        <div className='grid items-start gap-x-8 gap-y-6 lg:grid-cols-[1.5fr_1fr]'>
          {/* A disabled fieldset locks every input inside it. */}
          <fieldset disabled={saving} className='flex min-w-0 flex-col gap-6'>
            <FormSection title='Shop'>
              <form.AppField
                name='shopName'
                children={(field) => (
                  <field.TextField
                    label='Shop name'
                    required
                    autoFocus
                    autoComplete='off'
                    maxLength={60}
                    description='Customers see this'
                  />
                )}
              />
              <form.AppField
                name='sells'
                mode='array'
                children={(field) => (
                  <field.CheckboxGroupField
                    label='Sells'
                    required
                    options={PRODUCTS}
                    className='grid sm:grid-cols-2'
                  />
                )}
              />
            </FormSection>

            <FormSection
              title='Shop contact'
              hint='For our staff and riders. Customers never see it.'
            >
              <div className='grid items-start gap-4 sm:grid-cols-2'>
                <form.AppField
                  name='phone'
                  children={(field) => (
                    <field.TextField
                      label='Phone (+91)'
                      required
                      type='tel'
                      inputMode='numeric'
                      autoComplete='off'
                      maxLength={10}
                      placeholder='10 digit number'
                      description='Mobile, or landline with area code'
                    />
                  )}
                />
                <form.AppField
                  name='email'
                  children={(field) => (
                    <field.TextField
                      label='Email'
                      required
                      type='email'
                      autoComplete='off'
                      maxLength={191}
                      placeholder='name@example.com'
                    />
                  )}
                />
              </div>
            </FormSection>

            <FormSection
              title='Delivery by'
              hint={orders > 0 ? `Can't change now: ${openOrdersText(orders)}.` : undefined}
            >
              <form.AppField
                name='deliveryMode'
                children={() => <DeliveryModeField disabled={saving || orders > 0} />}
              />
            </FormSection>
          </fieldset>

          <LockedDetailsCard vendor={vendor} />
        </div>

        <form.Subscribe selector={(state) => state.isDefaultValue}>
          {(unchanged) => (
            <div className='flex flex-col gap-3 border-t pt-4 sm:flex-row'>
              <Button type='submit' loading={saving} disabled={saving || unchanged || outdated}>
                {saving ? 'Saving…' : 'Save changes'}
              </Button>
              <Button
                type='button'
                variant='outline'
                disabled={saving}
                onClick={() => mayLeave() && router.push(vendorHref(vendor.id))}
              >
                Cancel
              </Button>
            </div>
          )}
        </form.Subscribe>
      </form>

      <ChangeDeliveryDialog
        mode={(toConfirm?.deliveryMode ?? null) satisfies DeliveryMode | null}
        saving={saving}
        onConfirm={() => toConfirm && void send(toConfirm)}
        onCancel={() => setToConfirm(null)}
      />
    </>
  );
}
