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
import { clearRefusal, refuseField } from '@/features/catalog-masters/shared/lib/refuse-field';
import { storeName } from '@/features/pricing/shared/lib/pack-size';
import { focusFirstError } from '@/features/vendor-applications/lib/focus-first-error';
import { toProblem, type Problem } from '@/features/vendor-applications/lib/problems';
import { ApiError } from '@/lib/api/api-error';
import { useAppForm } from '@/lib/form';
import { StockHead } from '../../shared/components/stock-head';
import { StockNumbers } from '../../shared/components/stock-numbers';
import { stockName } from '../../shared/lib/text';
import type { Adjustment, StockBatch, StockItemDetail } from '../../types';
import { useCreateAdjustment } from '../api/use-create-adjustment';
import { useReverseAdjustment } from '../api/use-reverse-adjustment';
import {
  adds,
  adjustSchema,
  emptyAdjustment,
  NOTE_MAX,
  previewOf,
  toAdjustmentBody,
  type AdjustInput
} from '../schemas/adjustment';
import { AdjustPreview } from './adjust-preview';
import { BatchField } from './batch-field';
import { ReasonField } from './reason-field';

type Notice = { tone: 'warning'; message: string } | ({ tone: 'error' } & Problem);

/** Codes that bring the numbers of now with them. */
const NEW_NUMBERS = new Set(['STOCK_CHANGED', 'STOCK_NOT_AVAILABLE']);

/** Pieces out or in, with what happens shown before it is saved. */
export function AdjustForm({
  detail,
  batches,
  start,
  onWaiting,
  onClose
}: {
  detail: StockItemDetail;
  batches: StockBatch[];
  /** Filled in when the panel opens. */
  start?: Partial<AdjustInput>;
  onWaiting: (adjustment: Adjustment) => void;
  onClose: () => void;
}) {
  const [stock, setStock] = useState(detail.stock_item);
  const [notice, setNotice] = useState<Notice | null>(null);
  // The same key for every try of this panel: a second tap or a lost answer never saves twice.
  const [key, setKey] = useState(() => crypto.randomUUID());
  const formRef = useRef<HTMLFormElement>(null);
  const save = useCreateAdjustment();
  const reverse = useReverseAdjustment();
  const name = stockName(stock.pack_size);
  const context = { stock, batches };
  const now: StockItemDetail = { ...detail, stock_item: stock };

  const [defaultValues] = useState<AdjustInput>(() => ({ ...emptyAdjustment, ...start }));
  const form = useAppForm({
    defaultValues,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: adjustSchema(context) },
    onSubmitInvalid: () => focusFirstError(formRef.current),
    onSubmit: ({ value }) => send(value)
  });
  const { mayLeave } = leaveGuard(() => form.state.isDefaultValue);
  usePanelGuard(() => !save.isPending && mayLeave());

  async function send(input: AdjustInput) {
    setNotice(null);
    clearRefusal(form, 'pieces');
    try {
      const saved = await save.mutateAsync(toAdjustmentBody(input, context, key));
      const pieces = Math.abs(saved.quantity);
      if (saved.status === 'waiting') {
        toast.success(`Sent for approval. ${countOf(pieces, 'piece')} of ${name}`);
        onWaiting(saved);
      } else {
        toast.success(
          `${countOf(pieces, 'piece')} ${saved.quantity < 0 ? 'taken out' : 'added'}. ${saved.stock_item.on_hand.toLocaleString('en-IN')} on hand`,
          { action: { label: 'Undo', onClick: () => void undo(saved.id) } }
        );
      }
      onClose();
    } catch (error) {
      refused(error);
    }
  }

  function refused(error: unknown) {
    if (error instanceof ApiError) {
      const { on_hand: onHand, reserved, available } = error.details;
      if (
        NEW_NUMBERS.has(error.code) &&
        typeof onHand === 'number' &&
        typeof reserved === 'number' &&
        typeof available === 'number'
      ) {
        setStock((old) => ({ ...old, on_hand: onHand, reserved, available }));
        if (error.code === 'STOCK_CHANGED') {
          return setNotice({ tone: 'warning', message: error.message });
        }
      }
      if (error.code === 'IDEMPOTENCY_KEY_REUSED') {
        setKey(crypto.randomUUID());
        return setNotice({
          tone: 'warning',
          message:
            'Your first try was saved after all. Look at the adjustments of this product before you save again.'
        });
      }
      const [pieces] = error.fieldErrors.quantity ?? [];
      if (pieces || error.code === 'STOCK_NOT_AVAILABLE' || error.code === 'BATCH_NOT_ENOUGH') {
        refuseField(form, 'pieces', pieces ?? error.message);
        return focusFirstError(formRef.current);
      }
    }
    setNotice({ tone: 'error', ...toProblem(error, 'The adjustment was not saved. Try again.') });
  }

  // The panel is closed by then, so this can't use callbacks of the mutation.
  async function undo(id: string) {
    try {
      const { adjustment } = await reverse.mutateAsync(id);
      toast.success(
        `Undone. ${adjustment.stock_item.on_hand.toLocaleString('en-IN')} on hand again`
      );
    } catch (error) {
      toast.error(toProblem(error, 'That was not undone. Try again.').message);
    }
  }

  return (
    <form
      ref={formRef}
      noValidate
      aria-label={`Adjust the stock of ${name}`}
      className='flex flex-1 flex-col gap-5'
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <StockHead packSize={stock.pack_size} place={storeName(stock.store)}>
        <StockNumbers stock={stock} />
      </StockHead>
      {notice && (
        <AuthBanner
          tone={notice.tone}
          requestId={notice.tone === 'error' ? notice.requestId : undefined}
        >
          {notice.message}
        </AuthBanner>
      )}
      <fieldset disabled={save.isPending} className='flex min-w-0 flex-col gap-5'>
        <form.AppField name='reason'>{() => <ReasonField />}</form.AppField>
        <form.Subscribe selector={({ values }) => values.reason}>
          {(reason) =>
            reason === 'correction' && (
              <form.AppField name='direction'>
                {() => (
                  <ChoiceCardsField
                    legend='Direction'
                    disabled={save.isPending}
                    className='sm:grid-cols-2'
                    options={[
                      { value: 'take_out', title: 'Take out' },
                      { value: 'add', title: 'Add' }
                    ]}
                  />
                )}
              </form.AppField>
            )
          }
        </form.Subscribe>
        <form.Subscribe selector={({ values }) => values}>
          {(values) =>
            values.reason !== '' && (
              <>
                <form.AppField name='pieces'>
                  {(field) => (
                    <field.TextField
                      label={adds(values) ? 'Pieces to add' : 'Pieces to take out'}
                      required
                      inputMode='numeric'
                      autoComplete='off'
                      maxLength={5}
                      placeholder='For example 2'
                      description={
                        stock.pack_size ? `Whole packs of ${stock.pack_size.label}` : undefined
                      }
                    />
                  )}
                </form.AppField>
                {!adds(values) && batches.length > 1 && (
                  <form.AppField name='batch'>
                    {() => <BatchField batches={batches} disabled={save.isPending} />}
                  </form.AppField>
                )}
                {preview(values)}
              </>
            )
          }
        </form.Subscribe>
        <form.Subscribe selector={({ values }) => values.reason === 'correction'}>
          {(needed) => (
            <form.AppField name='note'>
              {(field) => (
                <field.TextField
                  label='Note'
                  required={needed}
                  autoComplete='off'
                  maxLength={NOTE_MAX}
                  placeholder={needed ? 'What was wrong' : 'For example: torn packs'}
                  description='Seen in the movements'
                />
              )}
            </form.AppField>
          )}
        </form.Subscribe>
      </fieldset>
      <form.Subscribe selector={({ values }) => values}>
        {(values) => (
          <PanelActions
            label={buttonLabel(values)}
            savingLabel='Saving…'
            saving={save.isPending}
            disabled={save.isPending || values.reason === ''}
            readOnly={false}
            onCancel={() => mayLeave() && onClose()}
          />
        )}
      </form.Subscribe>
    </form>
  );

  function previewFor(values: AdjustInput) {
    // Nothing to show for pieces that can't be taken out.
    if (!adjustSchema(context).safeParse({ ...values, note: 'any note' }).success) return null;
    const batch = adds(values) ? undefined : batches.find(({ id }) => id === values.batch);
    return previewOf(values, now, batch?.blocked);
  }

  function preview(values: AdjustInput) {
    const shown = previewFor(values);
    return shown && <AdjustPreview detail={now} preview={shown} />;
  }

  function buttonLabel(values: AdjustInput) {
    if (values.reason === '') return 'Choose a reason';
    const shown = previewFor(values);
    if (!shown) return adds(values) ? 'Add' : 'Take out';
    if (shown.needsApproval) return 'Send for approval';
    return `${shown.change > 0 ? 'Add' : 'Take out'} ${shown.pieces.toLocaleString('en-IN')}`;
  }
}
