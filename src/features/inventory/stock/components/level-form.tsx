'use client';

import { revalidateLogic } from '@tanstack/react-form';
import { useRef, useState } from 'react';
import { toast } from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { ChoiceCardsField } from '@/features/catalog-masters/shared/components/choice-cards-field';
import { PanelActions } from '@/features/catalog-masters/shared/components/panel-actions';
import { usePanelGuard } from '@/features/catalog-masters/shared/hooks/use-panel-guard';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { leaveGuard } from '@/features/catalog-masters/shared/lib/leave-guard';
import { storeName } from '@/features/pricing/shared/lib/pack-size';
import { focusFirstError } from '@/features/vendor-applications/lib/focus-first-error';
import { toProblem, type Problem } from '@/features/vendor-applications/lib/problems';
import { ApiError } from '@/lib/api/api-error';
import { useAppForm } from '@/lib/form';
import { StockHead } from '../../shared/components/stock-head';
import { StockNumbers } from '../../shared/components/stock-numbers';
import { stockName } from '../../shared/lib/text';
import { readPieces } from '../../shared/schemas/pieces';
import type { StockItem } from '../../types';
import { useSetReorderLevel } from '../api/use-set-reorder-level';
import { levelSchema, toLevelBody, toLevelInput, type LevelInput } from '../schemas/level';

type Notice = { kind: 'conflict'; text: string } | ({ kind: 'problem' } & Problem);

const FAILED = 'The reorder level was not saved. Try again.';

export function LevelForm({
  loaded,
  city,
  onReload,
  onClose
}: {
  loaded: StockItem;
  /** Null when the level can only be set for this store. */
  city: { name: string; stores: number } | null;
  /** The product of now, or null when it can't be loaded. */
  onReload: () => Promise<StockItem | null>;
  onClose: () => void;
}) {
  // What it was when somebody looked at it. It only moves on when the person says so.
  const [base, setBase] = useState(loaded);
  const [notice, setNotice] = useState<Notice | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const save = useSetReorderLevel();
  const name = stockName(base.pack_size);
  const locked = save.isPending || notice?.kind === 'conflict';

  const [defaultValues] = useState(() => toLevelInput(loaded));
  const form = useAppForm({
    defaultValues,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: levelSchema },
    onSubmitInvalid: () => focusFirstError(formRef.current),
    onSubmit: ({ value }) => send(value)
  });
  const { mayLeave } = leaveGuard(() => form.state.isDefaultValue);
  usePanelGuard(() => !save.isPending && mayLeave());

  async function send(input: LevelInput) {
    setNotice(null);
    try {
      const body = toLevelBody(input, base);
      const { data, meta } = await save.mutateAsync({ id: base.id, body });
      const level = body.reorder_level;
      const text = level === null ? 'no reorder level' : `reorder at ${level}`;
      toast.success(
        input.where === 'city'
          ? `${name}: ${text} in ${countOf(meta.changed_stores, 'store')}`
          : `${name}: ${text}`,
        input.where === 'city'
          ? undefined
          : { action: { label: 'Undo', onClick: () => void undo(data.level_version) } }
      );
      onClose();
    } catch (error) {
      setNotice(
        error instanceof ApiError && error.code === 'STOCK_LEVEL_VERSION_CONFLICT'
          ? { kind: 'conflict', text: error.message }
          : { kind: 'problem', ...toProblem(error, FAILED) }
      );
    }
  }

  // The panel is closed by then, so this can't use callbacks of the mutation.
  async function undo(version: number) {
    try {
      await save.mutateAsync({ id: base.id, body: { reorder_level: base.reorder_level, version } });
      toast.success(`${name} is back to the level before`);
    } catch (error) {
      toast.error(toProblem(error, FAILED).message);
    }
  }

  async function reload() {
    const fresh = await onReload();
    if (!fresh) {
      return setNotice({ kind: 'problem', message: "Couldn't load the new level. Try again." });
    }
    setBase(fresh);
    form.reset(toLevelInput(fresh));
    setNotice(null);
  }

  return (
    <form
      ref={formRef}
      noValidate
      aria-label={`Set the reorder level of ${name}`}
      className='flex flex-1 flex-col gap-5'
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <StockHead packSize={base.pack_size} place={storeName(base.store)}>
        <StockNumbers stock={base} />
      </StockHead>
      {notice?.kind === 'conflict' && (
        <AuthBanner tone='warning'>
          <p>
            {notice.text}{' '}
            <button type='button' className='font-medium underline' onClick={() => void reload()}>
              Load the new level
            </button>
          </p>
        </AuthBanner>
      )}
      {notice?.kind === 'problem' && (
        <AuthBanner tone='error' requestId={notice.requestId}>
          {notice.message}
        </AuthBanner>
      )}
      <fieldset disabled={locked} className='flex min-w-0 flex-col gap-5'>
        <form.AppField name='level'>
          {(field) => {
            const level = readPieces(field.state.value);
            return (
              <field.TextField
                label='Reorder at'
                inputMode='numeric'
                autoComplete='off'
                autoFocus
                maxLength={5}
                description={
                  level === null
                    ? 'Empty means: no warning. The product still shows as out of stock when nothing is left.'
                    : `Shows under Low stock when ${level.toLocaleString('en-IN')} or fewer are available`
                }
              />
            );
          }}
        </form.AppField>
        {city && city.stores > 1 && (
          <form.AppField name='where'>
            {() => (
              <ChoiceCardsField
                legend='Where'
                disabled={locked}
                options={[
                  { value: 'this', title: 'This store only', hint: base.store.name },
                  {
                    value: 'city',
                    title: `All ${city.stores} stores in ${city.name}`,
                    hint: 'Each can be changed later'
                  }
                ]}
              />
            )}
          </form.AppField>
        )}
      </fieldset>
      <PanelActions
        label='Save level'
        savingLabel='Saving…'
        saving={save.isPending}
        disabled={locked}
        readOnly={false}
        onCancel={() => mayLeave() && onClose()}
      />
    </form>
  );
}
