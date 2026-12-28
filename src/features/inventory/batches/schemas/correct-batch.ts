import { z } from 'zod';
import { formatDay } from '@/features/vendor-applications/lib/dates';
import { REASON_MAX } from '../../shared/schemas/reject';
import type { CorrectBatchBody, StockBatch } from '../../types';

export const BATCH_NUMBER_MAX = 40;

/** The first day a best before date can have. */
export const dateRule = (date: string, { received_on: came }: Pick<StockBatch, 'received_on'>) =>
  date === ''
    ? 'Type the date on the pack'
    : date < came
      ? `Before the day it came (${formatDay(came)})`
      : null;

export const correctBatchSchema = (batch: Pick<StockBatch, 'received_on'>) =>
  z.object({
    batchNumber: z.string().max(BATCH_NUMBER_MAX),
    expiresOn: z.string().superRefine((date, ctx) => {
      const message = dateRule(date, batch);
      if (message) ctx.addIssue({ code: 'custom', message });
    }),
    reason: z.string().trim().min(5, 'Write a reason, at least 5 letters').max(REASON_MAX)
  });

export type CorrectBatchInput = z.infer<ReturnType<typeof correctBatchSchema>>;

export const batchToInput = (batch: StockBatch): CorrectBatchInput => ({
  batchNumber: batch.batch_number ?? '',
  expiresOn: batch.expires_on ?? '',
  reason: ''
});

export const toCorrectBody = (
  { batchNumber, expiresOn, reason }: CorrectBatchInput,
  { version }: Pick<StockBatch, 'version'>
): CorrectBatchBody => ({
  expires_on: expiresOn,
  batch_number: batchNumber.trim() || null,
  reason: reason.trim(),
  version
});
