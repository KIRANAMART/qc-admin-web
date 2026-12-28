'use client';

import { revalidateLogic, useSelector } from '@tanstack/react-form';
import { useRef, useState } from 'react';
import { toast } from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { MasterPanel } from '@/features/catalog-masters/shared/components/master-panel';
import { PanelActions } from '@/features/catalog-masters/shared/components/panel-actions';
import { PanelProblem } from '@/features/catalog-masters/shared/components/panel-problem';
import { usePanelGuard } from '@/features/catalog-masters/shared/hooks/use-panel-guard';
import { leaveGuard } from '@/features/catalog-masters/shared/lib/leave-guard';
import { focusFirstError } from '@/features/vendor-applications/lib/focus-first-error';
import { useAppForm } from '@/lib/form';
import { NoteField } from '../../settings/components/note-field';
import { SettingProblemBanner } from '../../settings/components/setting-problem-banner';
import { SwitchRow } from '../../settings/components/switch-row';
import { useSettingProblem } from '../../settings/hooks/use-setting-problem';
import { listOf, shortListOf, wholeRupees } from '../../settings/lib/text';
import { toNote } from '../../settings/schemas/note';
import type { CodSetting } from '../../types';
import { useSaveCod } from '../api/use-save-cod';
import { cashText, cityName, codKey, isDefaultCod } from '../lib/cod-text';
import { codSchema, codToInput, readMax } from '../schemas/cod';
import { PaymentPreview } from './payment-preview';

interface Props {
  /** "default", the id of a city, or null while it is closed. */
  selected: string | null;
  settings: CodSetting[];
  /** The newest settings; null when they can't be loaded. */
  onReload: () => Promise<CodSetting[] | null>;
  onClose: () => void;
}

/** PRC-W2.4: cash on or off, and the most to pay in cash, for all cities or one. */
export function CodPanel({ selected, ...rest }: Props) {
  const setting = rest.settings.find((one) => codKey(one) === selected);
  return (
    <MasterPanel
      open={selected !== null}
      title={
        setting
          ? `Cash on delivery, ${isDefaultCod(setting) ? 'all cities' : cityName(setting)}`
          : 'Cash on delivery'
      }
      description='Counts for new checkouts within a minute.'
      onClose={rest.onClose}
    >
      {setting ? (
        <CodForm key={selected} setting={setting} {...rest} />
      ) : (
        <PanelProblem
          what='city'
          error={null}
          onRetry={() => void rest.onReload()}
          onClose={rest.onClose}
        />
      )}
    </MasterPanel>
  );
}

function CodForm({
  setting: loaded,
  settings,
  onReload,
  onClose
}: Omit<Props, 'selected'> & { setting: CodSetting }) {
  // A background refresh must not move the version under the form.
  const [saved, setSaved] = useState(loaded);
  const [loading, setLoading] = useState(false);
  const save = useSaveCod();
  const { problem, ...problems } = useSettingProblem('The setting was');
  const formRef = useRef<HTMLFormElement>(null);
  const isAll = isDefaultCod(saved);
  const name = isAll ? 'all cities' : cityName(saved);
  const form = useAppForm({
    defaultValues: codToInput(saved),
    validationLogic: revalidateLogic(),
    validators: { onDynamic: codSchema },
    onSubmitInvalid: () => focusFirstError(formRef.current),
    onSubmit: async ({ value }) => {
      problems.clear();
      const { enabled } = value;
      const max = readMax(value.max) ?? saved.max_order_paise;
      try {
        await save.mutateAsync({
          cityId: saved.city_id,
          setting: { enabled, max_order_paise: max, version: saved.version },
          note: toNote(value.note)
        });
      } catch (error) {
        return problems.show(error);
      }
      toast.success(
        enabled
          ? `${isAll ? 'The default is' : `${name} takes`} cash up to ${wholeRupees(max)} now`
          : `Only online payment in ${name} now`
      );
      onClose();
    }
  });
  const input = useSelector(form.store, (state) => state.values);
  const changed = input.enabled !== saved.enabled || input.max !== codToInput(saved).max;
  const { mayLeave } = leaveGuard(() => !changed && input.note === '');
  usePanelGuard(() => !save.isPending && mayLeave());

  const readOnly = !saved.may_edit;
  const locked = readOnly || save.isPending;
  const max = readMax(input.max);
  /** Without cash nobody could order. */
  const stopped = !input.enabled && saved.enabled && !saved.may_switch_off;
  const switchingOff = !input.enabled && saved.enabled && !stopped;

  const load = async () => {
    setLoading(true);
    const next = (await onReload())?.find((one) => codKey(one) === codKey(saved));
    setLoading(false);
    if (!next) return;
    setSaved(next);
    problems.loaded();
  };

  return (
    <form
      ref={formRef}
      noValidate
      aria-label={`Cash on delivery, ${name}`}
      className='flex flex-1 flex-col gap-5'
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <SettingProblemBanner
        problem={problem}
        what='this setting'
        now={cashText(saved)}
        loading={loading}
        onLoad={() => void load()}
      />
      <form.AppField name='enabled'>
        {() => <SwitchRow label='Customers can pay in cash' disabled={locked} />}
      </form.AppField>
      {input.enabled && (
        <form.AppField name='max'>
          {(field) => (
            <field.TextField
              label='Most to pay in cash, ₹'
              required
              inputMode='numeric'
              autoComplete='off'
              maxLength={7}
              disabled={locked}
              description='The whole bill, with fees and after a coupon'
            />
          )}
        </form.AppField>
      )}
      {stopped ? (
        <AuthBanner tone='error'>
          <p>
            <strong>Online payment is not live yet.</strong> Without cash, nobody in{' '}
            {isAll ? listOf(followers(settings)) || 'a new city' : name} can order. Switch on online
            payment first.
          </p>
        </AuthBanner>
      ) : switchingOff ? (
        <AuthBanner tone='warning'>
          <p>
            <strong>Customers in {name} can then only pay online.</strong> Open cash orders stay and
            are still paid to the rider.
          </p>
        </AuthBanner>
      ) : (
        <p className='text-sm'>{whereItCounts(saved, settings)}</p>
      )}
      {input.enabled && max !== null && (
        <PaymentPreview place={name} enabled max_order_paise={max} />
      )}
      {!readOnly && (
        <form.AppField name='note'>{() => <NoteField disabled={locked} />}</form.AppField>
      )}
      <PanelActions
        label={switchingOff ? 'Switch off cash' : 'Save'}
        savingLabel='Saving…'
        saving={save.isPending}
        // A city may get the values of today as its own; the same own values change nothing.
        disabled={
          locked || stopped || problem?.kind === 'conflict' || (!changed && (saved.own || isAll))
        }
        readOnly={readOnly}
        onCancel={() => mayLeave() && onClose()}
      />
    </form>
  );
}

const cities = (settings: CodSetting[], own: boolean) =>
  settings.filter((one) => !isDefaultCod(one) && one.own === own).map(cityName);
const followers = (settings: CodSetting[]) => cities(settings, false);

function whereItCounts(saved: CodSetting, settings: CodSetting[]): string {
  const now = `Now ${cashText(saved)}`;
  if (!isDefaultCod(saved)) {
    return saved.own
      ? `${now}, own setting.`
      : `${now}, from the default. ${cityName(saved)} then has its own setting.`;
  }
  const following = followers(settings);
  const own = cities(settings, true);
  return [
    `${now}.`,
    following.length > 0 && `Counts for ${shortListOf(following)}.`,
    own.length > 0 &&
      `${shortListOf(own)} ${own.length === 1 ? 'has its' : 'have their'} own setting.`
  ]
    .filter(Boolean)
    .join(' ');
}
