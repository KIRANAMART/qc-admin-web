'use client';

import { revalidateLogic } from '@tanstack/react-form';
import { useRef, useState } from 'react';
import { toast } from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { MasterPanel } from '@/features/catalog-masters/shared/components/master-panel';
import { PanelActions } from '@/features/catalog-masters/shared/components/panel-actions';
import { usePanelGuard } from '@/features/catalog-masters/shared/hooks/use-panel-guard';
import { leaveGuard } from '@/features/catalog-masters/shared/lib/leave-guard';
import { clearRefusal, refuseField } from '@/features/catalog-masters/shared/lib/refuse-field';
import { storeName } from '@/features/pricing/shared/lib/pack-size';
import { formatDate } from '@/features/vendor-applications/lib/dates';
import { focusFirstError } from '@/features/vendor-applications/lib/focus-first-error';
import { toProblem, type Problem } from '@/features/vendor-applications/lib/problems';
import { ApiError } from '@/lib/api/api-error';
import { useAppForm } from '@/lib/form';
import { StockHead } from '../../shared/components/stock-head';
import { REASON_MAX } from '../../shared/schemas/reject';
import type { StockBatch } from '../../types';
import { useCorrectBatch } from '../api/use-correct-batch';
import { batchName, cameText } from '../lib/batch-text';
import {
  BATCH_NUMBER_MAX,
  batchToInput,
  correctBatchSchema,
  toCorrectBody,
  type CorrectBatchInput
} from '../schemas/correct-batch';

/** For typing mistakes. Pieces are changed with an adjustment, never here. */
export function CorrectBatchPanel({
  batch,
  onClose
}: {
  /** Null while the panel is closed. */
  batch: StockBatch | null;
  onClose: () => void;
}) {
  return (
    <MasterPanel
      open={batch !== null}
      title='Correct batch or date'
      description='As it is printed on the pack.'
      onClose={onClose}
    >
      {batch && (
        <CorrectBatchForm key={`${batch.id}-${batch.version}`} batch={batch} onClose={onClose} />
      )}
    </MasterPanel>
  );
}

const FIELDS = {
  batch_number: 'batchNumber',
  expires_on: 'expiresOn',
  reason: 'reason'
} as const satisfies Record<string, keyof CorrectBatchInput>;

function CorrectBatchForm({ batch, onClose }: { batch: StockBatch; onClose: () => void }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const correct = useCorrectBatch();
  const [start] = useState(() => batchToInput(batch));
  const form = useAppForm({
    defaultValues: start,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: correctBatchSchema(batch) },
    onSubmitInvalid: () => focusFirstError(formRef.current),
    onSubmit: ({ value }) => send(value)
  });
  const { mayLeave } = leaveGuard(() => form.state.isDefaultValue);
  usePanelGuard(() => !correct.isPending && mayLeave());

  async function send(input: CorrectBatchInput) {
    setProblem(null);
    try {
      const saved = await correct.mutateAsync({ id: batch.id, body: toCorrectBody(input, batch) });
      toast.success(
        saved.sell_until
          ? `Saved. The last day to sell is ${formatDate(saved.sell_until)}`
          : 'Batch saved'
      );
      onClose();
    } catch (error) {
      const refused = error instanceof ApiError ? Object.entries(error.fieldErrors) : [];
      for (const [name, [text]] of refused) {
        const field = FIELDS[name as keyof typeof FIELDS];
        if (!field || !text) continue;
        clearRefusal(form, field);
        refuseField(form, field, text);
      }
      if (refused.length > 0) return void focusFirstError(formRef.current);
      setProblem(toProblem(error, 'The batch was not saved. Try again.'));
    }
  }

  return (
    <form
      ref={formRef}
      noValidate
      aria-label={`Correct batch ${batchName(batch)}`}
      className='flex flex-1 flex-col gap-5'
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <StockHead packSize={batch.stock_item.pack_size} place={storeName(batch.stock_item.store)}>
        <span>
          {batch.pieces.toLocaleString('en-IN')} left. {cameText(batch)}
        </span>
      </StockHead>
      {problem && (
        <AuthBanner tone='error' requestId={problem.requestId}>
          {problem.message}
        </AuthBanner>
      )}
      <fieldset disabled={correct.isPending} className='flex min-w-0 flex-col gap-5'>
        <form.AppField name='batchNumber'>
          {(field) => (
            <field.TextField
              label='Batch number'
              autoComplete='off'
              maxLength={BATCH_NUMBER_MAX}
              description='On the pack'
            />
          )}
        </form.AppField>
        <form.AppField name='expiresOn'>
          {(field) => (
            <field.TextField
              label='Best before'
              required
              type='date'
              min={batch.received_on}
              description={
                batch.expires_on
                  ? `Was ${formatDate(batch.expires_on)}. The last day to sell changes with it`
                  : 'There was none'
              }
            />
          )}
        </form.AppField>
        <form.AppField name='reason'>
          {(field) => (
            <field.TextField
              label='Why'
              required
              autoComplete='off'
              maxLength={REASON_MAX}
              placeholder='For example: typed wrong at goods inward'
              description='Goes to the audit log'
            />
          )}
        </form.AppField>
      </fieldset>
      <PanelActions
        label='Save'
        savingLabel='Saving…'
        saving={correct.isPending}
        disabled={correct.isPending}
        readOnly={false}
        onCancel={() => mayLeave() && onClose()}
      />
    </form>
  );
}
