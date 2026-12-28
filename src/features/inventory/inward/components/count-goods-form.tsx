'use client';

import { revalidateLogic, useSelector } from '@tanstack/react-form';
import { useRef, useState } from 'react';
import { Button } from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { ChoiceCardsField } from '@/features/catalog-masters/shared/components/choice-cards-field';
import { PanelActions } from '@/features/catalog-masters/shared/components/panel-actions';
import { usePanelGuard } from '@/features/catalog-masters/shared/hooks/use-panel-guard';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { leaveGuard } from '@/features/catalog-masters/shared/lib/leave-guard';
import { clearRefusal, refuseField } from '@/features/catalog-masters/shared/lib/refuse-field';
import { focusFirstError } from '@/features/vendor-applications/lib/focus-first-error';
import { toProblem, type Problem } from '@/features/vendor-applications/lib/problems';
import { ApiError } from '@/lib/api/api-error';
import { useAppForm } from '@/lib/form';
import { StockHead } from '../../shared/components/stock-head';
import { readPieces } from '../../shared/schemas/pieces';
import type { CountGoodsBody, GoodsReceiptLine } from '../../types';
import {
  countField,
  countGoodsSchema,
  countToInput,
  emptyBatch,
  MAX_BATCHES,
  piecesOf,
  toCountBody,
  type CountGoodsInput
} from '../schemas/count-goods';
import { BatchFields } from './batch-fields';
import { PiecesSummary } from './pieces-summary';
import { RefusedFields } from './refused-fields';

/**
 * Counts one product of a delivery (INV-W2.4): what came, what goes back, and the batches that stay.
 * No buying prices here: whoever counts doesn't need them.
 */
export function CountGoodsForm({
  line,
  note,
  onSave,
  onClose
}: {
  line: GoodsReceiptLine;
  /** Why the numbers on this device were refused later. */
  note?: string;
  /** Throws when a value is wrong. */
  onSave: (body: CountGoodsBody) => Promise<void>;
  onClose: () => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(note ? { message: note } : null);
  const [start] = useState(() => countToInput(line));
  const form = useAppForm({
    defaultValues: start,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: countGoodsSchema(line) },
    onSubmitInvalid: () => focusFirstError(formRef.current),
    onSubmit: ({ value }) => send(value)
  });
  const { mayLeave } = leaveGuard(() => form.state.isDefaultValue);
  usePanelGuard(() => !saving && mayLeave());

  const values = useSelector(form.store, (state) => state.values);
  const pieces = piecesOf(values, line);
  const came = readPieces(values.came);
  const extra = came === null ? 0 : came - line.expected;
  const { expected, may_keep: most } = line;

  return (
    <form.AppForm>
      <form
        ref={formRef}
        noValidate
        aria-label={`Count ${line.product_name}`}
        className='flex flex-1 flex-col gap-5'
        onSubmit={(e) => {
          e.preventDefault();
          void form.handleSubmit();
        }}
      >
        <StockHead packSize={line.pack_size} place={`${countOf(expected, 'piece')} to come`} />
        {problem && (
          <AuthBanner tone='error' requestId={problem.requestId}>
            {problem.message}
          </AuthBanner>
        )}
        <fieldset disabled={saving} className='flex min-w-0 flex-col gap-5'>
          <form.AppField name='came' listeners={{ onChange: ({ value }) => cameChanged(value) }}>
            {(field) => (
              <field.TextField
                label='Pieces that came'
                required
                inputMode='numeric'
                autoComplete='off'
                maxLength={5}
                description='Count everything, also broken ones'
              />
            )}
          </form.AppField>
          {came === 0 && (
            <p className='text-sm'>
              Nothing came. The {countOf(expected, 'piece')} stay on order until you finish. Then
              you choose if they are still coming.
            </p>
          )}
          {values.refuses === 'too_many' && (
            <AuthBanner tone='error'>
              <p>
                <strong>{extra.toLocaleString('en-IN')} more than ordered.</strong> You can keep at
                most {most.toLocaleString('en-IN')}. Refuse{' '}
                {(expected + extra - most).toLocaleString('en-IN')} or more.
              </p>
            </AuthBanner>
          )}
          {values.refuses === 'no' && extra > 0 && (
            <form.AppField name='extra'>
              {() => (
                <ChoiceCardsField
                  legend={`${extra.toLocaleString('en-IN')} more than ordered`}
                  required
                  options={[
                    {
                      value: 'send_back',
                      title: `Send the ${extra.toLocaleString('en-IN')} back`
                    },
                    {
                      value: 'keep',
                      title: `Keep the ${extra.toLocaleString('en-IN')}`,
                      hint: 'They are paid too'
                    }
                  ]}
                />
              )}
            </form.AppField>
          )}
          {values.refuses !== 'no' && <RefusedFields />}
          {pieces?.kept !== 0 &&
            values.batches.map((_, index) => (
              <BatchFields
                // Batches have no id of their own; they are only added at the end.
                // oxlint-disable-next-line react/no-array-index-key
                key={index}
                index={index}
                line={line}
                onRefuse={() => refuseBatch(index)}
                onRemove={() => removeBatch(index)}
              />
            ))}
          {came !== null && came > 0 && (
            <div className='flex flex-wrap gap-x-6 gap-y-2'>
              {values.refuses === 'no' ? (
                <LinkButton onClick={() => form.setFieldValue('refuses', 'yes')}>
                  Refuse some pieces
                </LinkButton>
              ) : (
                values.refuses === 'yes' && (
                  <LinkButton onClick={refuseNone}>Refuse nothing</LinkButton>
                )
              )}
              {pieces?.kept !== 0 && values.batches.length < MAX_BATCHES && (
                <LinkButton onClick={addBatch}>+ Add a batch</LinkButton>
              )}
            </div>
          )}
          {pieces && pieces.kept <= most && <PiecesSummary pieces={pieces} expected={expected} />}
        </fieldset>
        <PanelActions
          label='Save and next'
          savingLabel='Saving…'
          saving={saving}
          disabled={saving}
          readOnly={false}
          onCancel={() => mayLeave() && onClose()}
        />
      </form>
    </form.AppForm>
  );

  /** More than can be kept: some have to go back, so the box for it opens by itself. */
  function cameChanged(text: string) {
    const count = readPieces(text);
    const { refuses } = form.state.values;
    if (count === null || refuses === 'yes') return;
    if (count > most) {
      form.setFieldValue('refuses', 'too_many');
      form.setFieldValue('refused', String(count - most));
      form.setFieldValue('reason', 'not_ordered');
    } else if (refuses === 'too_many') refuseNone();
  }

  function refuseNone() {
    form.setFieldValue('refuses', 'no');
    form.setFieldValue('refused', '');
    form.setFieldValue('reason', '');
  }

  /** Too old to sell: all of these pieces go back, on top of those refused already. */
  function refuseBatch(index: number) {
    const { batches, refused } = form.state.values;
    const all = piecesOf(form.state.values, line);
    const alone = batches.length === 1;
    const more = readPieces(batches[index]?.pieces ?? '') ?? 0;
    const before = values.refuses === 'no' ? (all?.refused ?? 0) : (readPieces(refused) ?? 0);
    form.setFieldValue('refuses', 'yes');
    form.setFieldValue('refused', String(alone ? (came ?? 0) : before + more));
    form.setFieldValue('reason', 'short_date');
    if (!alone) removeBatch(index);
  }

  function addBatch() {
    form.setFieldValue('batches', (old) => [...old, emptyBatch(line)]);
  }

  function removeBatch(index: number) {
    form.setFieldValue('batches', (old) => old.filter((_, i) => i !== index));
  }

  async function send(input: CountGoodsInput) {
    setProblem(null);
    setSaving(true);
    try {
      await onSave(toCountBody(input, line));
    } catch (error) {
      const refused = error instanceof ApiError ? Object.entries(error.fieldErrors) : [];
      for (const [name, [text]] of refused) {
        const field = countField(name);
        clearRefusal(form, field);
        if (text) refuseField(form, field, text);
      }
      if (refused.length > 0) focusFirstError(formRef.current);
      else setProblem(toProblem(error, 'This product was not saved. Try again.'));
    } finally {
      setSaving(false);
    }
  }
}

const LinkButton = ({ onClick, children }: { onClick: () => void; children: string }) => (
  <Button type='button' variant='link' className='h-auto px-0 underline' onClick={onClick}>
    {children}
  </Button>
);
