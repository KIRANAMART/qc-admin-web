'use client';

import { revalidateLogic, useSelector } from '@tanstack/react-form';
import { useRef, useState } from 'react';
import { toast } from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { MasterPanel } from '@/features/catalog-masters/shared/components/master-panel';
import { PanelActions } from '@/features/catalog-masters/shared/components/panel-actions';
import { usePanelGuard } from '@/features/catalog-masters/shared/hooks/use-panel-guard';
import { leaveGuard } from '@/features/catalog-masters/shared/lib/leave-guard';
import { focusFirstError } from '@/features/vendor-applications/lib/focus-first-error';
import { useAppForm } from '@/lib/form';
import { NoteField } from '../../settings/components/note-field';
import { SettingProblemBanner } from '../../settings/components/setting-problem-banner';
import { useSettingProblem } from '../../settings/hooks/use-setting-problem';
import { toNote } from '../../settings/schemas/note';
import type { DefaultRate } from '../../types';
import { useSaveDefaultRate } from '../api/use-save-default-rate';
import { percentText, vendorsText } from '../lib/rate-text';
import { defaultRateSchema, readRate } from '../schemas/rate';
import { PayoutExample } from './payout-example';

interface Props {
  rate: DefaultRate;
  readOnly: boolean;
  /** The newest rate; null when it can't be loaded. */
  onReload: () => Promise<DefaultRate | null>;
  onClose: () => void;
}

/** PRC-W2.3: one rate for every vendor without its own. */
export function DefaultRatePanel({ open, ...rest }: Props & { open: boolean }) {
  return (
    <MasterPanel
      open={open}
      title='Change default rate'
      description='For every vendor without its own rate.'
      onClose={rest.onClose}
    >
      <DefaultRateForm {...rest} />
    </MasterPanel>
  );
}

function DefaultRateForm({ rate: loaded, readOnly, onReload, onClose }: Props) {
  // A background refresh must not move the version under the form.
  const [saved, setSaved] = useState(loaded);
  const [loading, setLoading] = useState(false);
  const save = useSaveDefaultRate();
  const { problem, ...problems } = useSettingProblem('The rate was');
  const formRef = useRef<HTMLFormElement>(null);
  const form = useAppForm({
    defaultValues: { percent: String(saved.percent), note: '' },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: defaultRateSchema },
    onSubmitInvalid: () => focusFirstError(formRef.current),
    onSubmit: async ({ value }) => {
      const next = readRate(value.percent);
      if (next === null) return;
      problems.clear();
      try {
        await save.mutateAsync({ percent: next, version: saved.version, note: toNote(value.note) });
      } catch (error) {
        return problems.show(error);
      }
      toast.success(`Default rate is ${percentText(next)} now`);
      onClose();
    }
  });
  const input = useSelector(form.store, (state) => state.values);
  const typed = readRate(input.percent);
  const changed = typed !== saved.percent;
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
      aria-label='Change default rate'
      className='flex flex-1 flex-col gap-5'
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <SettingProblemBanner
        problem={problem}
        what='the default rate'
        now={percentText(saved.percent)}
        loading={loading}
        onLoad={() => void load()}
      />
      <form.AppField name='percent'>
        {(field) => (
          <field.TextField
            label='Commission, %'
            required
            inputMode='decimal'
            autoComplete='off'
            maxLength={6}
            disabled={locked}
            description='Of the selling price with GST'
          />
        )}
      </form.AppField>
      {typed !== null && (
        <PayoutExample percent={typed} gstPercent={saved.gst_percent} saved={saved.percent} />
      )}
      {saved.vendors > 0 && <Consequences rate={saved} />}
      {!readOnly && (
        <form.AppField name='note'>{() => <NoteField disabled={locked} />}</form.AppField>
      )}
      <PanelActions
        label='Save default rate'
        savingLabel='Saving…'
        saving={save.isPending}
        disabled={locked || !changed || problem?.kind === 'conflict'}
        readOnly={readOnly}
        onCancel={() => mayLeave() && onClose()}
      />
    </form>
  );
}

/** How many vendors a new default touches, before it is saved. */
function Consequences({ rate }: { rate: DefaultRate }) {
  const { vendors, vendors_on_default: following } = rate;
  const own = vendors - following;
  return (
    <AuthBanner tone='info'>
      <p>
        <strong>
          {following === 0
            ? 'No vendor uses the default now.'
            : `${vendorsText(following)} ${following === 1 ? 'uses' : 'use'} the default.`}
        </strong>{' '}
        {following > 0 &&
          `A new rate counts for orders placed from now on. Older orders keep their rate. ${
            following === 1 ? 'The vendor gets' : 'They all get'
          } an SMS and an email. `}
        {own > 0 &&
          `${vendorsText(own)} ${own === 1 ? 'has its own rate and stays as it is' : 'have their own rate and stay as they are'}.`}
      </p>
    </AuthBanner>
  );
}
