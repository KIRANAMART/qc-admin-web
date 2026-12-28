'use client';

import { revalidateLogic, useSelector } from '@tanstack/react-form';
import { useRef, useState } from 'react';
import { toast } from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { PanelActions } from '@/features/catalog-masters/shared/components/panel-actions';
import { usePanelGuard } from '@/features/catalog-masters/shared/hooks/use-panel-guard';
import { leaveGuard } from '@/features/catalog-masters/shared/lib/leave-guard';
import { focusFirstError } from '@/features/vendor-applications/lib/focus-first-error';
import { ApiError } from '@/lib/api/api-error';
import { useAppForm } from '@/lib/form';
import { NoteField } from '../../settings/components/note-field';
import { SettingProblemBanner } from '../../settings/components/setting-problem-banner';
import { useSettingProblem } from '../../settings/hooks/use-setting-problem';
import { toNote } from '../../settings/schemas/note';
import type { DefaultRate, VendorRate } from '../../types';
import { useSaveVendorRate } from '../api/use-save-vendor-rate';
import { useVendorRate } from '../api/use-vendor-rate';
import { percentText } from '../lib/rate-text';
import { readRate, vendorRateSchema, type VendorRateInput } from '../schemas/rate';
import { PayoutExample } from './payout-example';
import { VendorPicker } from './vendor-picker';

/** One form to add and to change a rate. */
export function VendorRateForm({
  vendor: loaded,
  defaultRate,
  readOnly,
  onReload,
  onOpen,
  onClose
}: {
  /** Null: the vendor is picked in the form. */
  vendor: VendorRate | null;
  defaultRate: DefaultRate;
  readOnly: boolean;
  /** The newest rate; null when it can't be loaded. */
  onReload: () => Promise<VendorRate | null>;
  onOpen: (vendorId: string) => void;
  onClose: () => void;
}) {
  // A background refresh must not move the version under the form.
  const [saved, setSaved] = useState(loaded);
  const [loading, setLoading] = useState(false);
  const save = useSaveVendorRate();
  const { problem, ...problems } = useSettingProblem('The rate was');
  const formRef = useRef<HTMLFormElement>(null);
  const own = saved?.own ? saved.percent : null;
  const defaultValues: VendorRateInput = {
    vendor: saved && { id: saved.vendor_id, name: saved.vendor_name, number: saved.vendor_number },
    percent: own === null ? '' : String(own),
    note: ''
  };
  const form = useAppForm({
    defaultValues,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: vendorRateSchema },
    onSubmitInvalid: () => focusFirstError(formRef.current),
    onSubmit: async ({ value: { vendor, percent: text, note } }) => {
      const percent = readRate(text);
      if (!vendor || percent === null) return;
      problems.clear();
      try {
        await save.mutateAsync({
          vendorId: vendor.id,
          percent,
          version: saved?.version ?? 0,
          note: toNote(note)
        });
      } catch (error) {
        // Someone else was faster: the rate that is there now is shown below the vendor.
        if (!saved && error instanceof ApiError && error.code === 'COMMISSION_RATE_EXISTS') {
          await picked.refetch();
          return;
        }
        return problems.show(error);
      }
      toast.success(`${vendor.name} pays ${percentText(percent)} now`);
      onClose();
    }
  });
  const input = useSelector(form.store, (state) => state.values);
  // A vendor that was picked here may have a rate already.
  const picked = useVendorRate(saved ? null : (input.vendor?.id ?? null));
  const existing = picked.data?.own ? picked.data : null;

  const typed = readRate(input.percent);
  const changed = input.percent !== defaultValues.percent || (!saved && input.vendor !== null);
  const { mayLeave } = leaveGuard(() => !changed && input.note === '');
  usePanelGuard(() => !save.isPending && mayLeave());
  const locked = readOnly || save.isPending;

  const load = async () => {
    setLoading(true);
    const next = await onReload();
    setLoading(false);
    if (!next) return;
    setSaved(next);
    problems.loaded();
  };

  return (
    <form
      ref={formRef}
      noValidate
      aria-label={own === null ? 'Add vendor rate' : 'Change vendor rate'}
      className='flex flex-1 flex-col gap-5'
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <SettingProblemBanner
        problem={problem}
        what='this rate'
        now={saved ? percentText(saved.percent) : ''}
        loading={loading}
        onLoad={() => void load()}
      />
      {saved ? (
        <p className='text-sm'>
          <strong className='block break-words'>{saved.vendor_name}</strong>
          <span className='text-muted-foreground'>
            {[saved.vendor_number, saved.city_name, !saved.active && 'Suspended']
              .filter(Boolean)
              .join(' · ')}
          </span>
        </p>
      ) : (
        <form.AppField name='vendor'>{() => <VendorPicker disabled={locked} />}</form.AppField>
      )}
      {existing && (
        <AuthBanner tone='warning'>
          <p>
            <strong>This vendor already has an own rate of {percentText(existing.percent)}.</strong>{' '}
            Change the rate that is there.{' '}
            <button
              type='button'
              className='font-medium underline'
              onClick={() => onOpen(existing.vendor_id)}
            >
              Open {existing.vendor_name}
            </button>
          </p>
        </AuthBanner>
      )}
      <form.AppField name='percent'>
        {(field) => (
          <field.TextField
            label='Commission, %'
            required
            inputMode='decimal'
            autoComplete='off'
            maxLength={6}
            placeholder='e.g. 9'
            disabled={locked}
            description={`${own === null ? '' : `Now ${percentText(own)}. `}The default is ${percentText(defaultRate.percent)}`}
          />
        )}
      </form.AppField>
      {typed === 0 && (
        <AuthBanner tone='warning'>
          <strong>We earn nothing on this vendor.</strong> You can still save it.
        </AuthBanner>
      )}
      {typed === defaultRate.percent && (
        <AuthBanner tone='warning'>
          <strong>Same as the default today.</strong> The vendor keeps {percentText(typed)} when the
          default changes later. Leave it out if you don’t want that.
        </AuthBanner>
      )}
      {typed === null ? (
        <p className='bg-muted rounded-md p-3 text-sm'>
          {saved ? 'Type a rate to see an example.' : 'Pick a vendor and a rate to see an example.'}
        </p>
      ) : (
        <>
          <PayoutExample
            percent={typed}
            gstPercent={defaultRate.gst_percent}
            saved={saved?.percent ?? defaultRate.percent}
          />
          <p className='text-sm'>
            Counts for orders placed from now on. The vendor gets an SMS and an email.
          </p>
        </>
      )}
      {!readOnly && (
        <form.AppField name='note'>
          {() => (
            <NoteField disabled={locked} description='For staff only, the vendor does not see it' />
          )}
        </form.AppField>
      )}
      <PanelActions
        label='Save rate'
        savingLabel='Saving…'
        saving={save.isPending}
        disabled={
          locked ||
          existing !== null ||
          problem?.kind === 'conflict' ||
          (own !== null && typed === own)
        }
        readOnly={readOnly}
        onCancel={() => mayLeave() && onClose()}
      />
    </form>
  );
}
