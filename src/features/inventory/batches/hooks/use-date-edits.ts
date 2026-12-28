import { useState } from 'react';
import { toast } from '@kiranamart/ui-web';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { ApiError } from '@/lib/api/api-error';
import type { StockBatch } from '../../types';
import { useCorrectBatch } from '../api/use-correct-batch';
import { dateRule } from '../schemas/correct-batch';

const REASON = 'Date read from the pack';

/** Dates typed in the list. They are saved together, but each row on its own: one wrong date stops no other. */
export function useDateEdits() {
  const correct = useCorrectBatch();
  const [dates, setDates] = useState<Readonly<Record<string, string>>>({});
  const [problems, setProblems] = useState<Readonly<Record<string, string>>>({});
  const [saving, setSaving] = useState(false);

  async function save(batches: StockBatch[]) {
    setSaving(true);
    const wrong: Record<string, string> = {};
    const done: string[] = [];
    for (const batch of batches) {
      const date = dates[batch.id];
      if (!date) continue;
      const rule = dateRule(date, batch);
      if (rule) {
        wrong[batch.id] = rule;
        continue;
      }
      try {
        await correct.mutateAsync({
          id: batch.id,
          body: {
            expires_on: date,
            batch_number: batch.batch_number,
            reason: REASON,
            version: batch.version
          }
        });
        done.push(batch.id);
      } catch (error) {
        wrong[batch.id] =
          (error instanceof ApiError && (error.fieldErrors.expires_on?.[0] ?? error.message)) ||
          'Not saved. Try again';
      }
    }
    setDates((old) => Object.fromEntries(Object.entries(old).filter(([id]) => !done.includes(id))));
    setProblems(wrong);
    setSaving(false);
    if (done.length > 0) toast.success(`${countOf(done.length, 'date')} saved`);
  }

  return {
    dates,
    problems,
    saving,
    typed: Object.keys(dates).length,
    type: (id: string, date: string) => {
      setDates(({ [id]: _old, ...others }) => (date ? { ...others, [id]: date } : others));
      setProblems(({ [id]: _old, ...others }) => others);
    },
    save
  };
}
