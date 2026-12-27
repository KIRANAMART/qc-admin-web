'use client';

import { countOf, productsCount } from '@/features/catalog-masters/shared/lib/format';
import { useStartImport } from '../api/use-start-import';
import { toImport } from '../lib/import-state';
import type { ImportJob } from '../types';
import { QuestionDialog } from './question-dialog';

/** The last question before anything is saved, with what is hard to turn back. */
export function StartDialog({
  open,
  job,
  onClose
}: {
  open: boolean;
  job: ImportJob;
  onClose: () => void;
}) {
  const start = useStartImport(job);
  const { counts } = job;
  const facts = [
    counts.new > 0 && `${productsCount(counts.new)} will be added.`,
    counts.drafts > 0 &&
      `${productsCount(counts.drafts)} will be ${counts.drafts === 1 ? 'a draft' : 'drafts'}, because something is missing.`,
    counts.changed > 0 &&
      `${productsCount(counts.changed)} will change. Old values are not kept in the file, export first if you may need them.`,
    counts.lower_mrps > 0 &&
      `${countOf(counts.lower_mrps, 'pack size gets', 'pack sizes get')} a lower MRP.`,
    counts.left_out > 0 && `${productsCount(counts.left_out)} will be left out.`
  ].filter((fact) => fact !== false);
  return (
    <QuestionDialog
      open={open}
      title={`Import ${productsCount(toImport(counts))}?`}
      description="An import can't be undone in one click."
      yes='Import'
      no='Cancel'
      busy={start.isPending}
      onNo={onClose}
      onYes={() => start.mutate(undefined, { onSettled: onClose })}
    >
      <ul className='flex list-disc flex-col gap-1.5 pl-5 text-sm'>
        {facts.map((fact) => (
          <li key={fact}>{fact}</li>
        ))}
      </ul>
    </QuestionDialog>
  );
}
