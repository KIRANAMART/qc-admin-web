import { AuthBanner } from '@/features/auth/components/auth-banner';
import { productsCount } from '@/features/catalog-masters/shared/lib/format';
import { isWorking } from '../lib/file-status';
import { currentStep } from '../lib/import-state';
import { importMessage } from '../lib/import-text';
import type { ImportAbilities, ImportJob } from '../types';
import { ErrorFileRow } from './error-file-row';
import { ImportButtons } from './import-buttons';
import { ImportFileCard } from './import-file-card';
import { ImportProgress } from './import-progress';
import { ImportResults } from './import-results';
import { ImportSteps } from './import-steps';
import { ImportTiles } from './import-tiles';

/** One import, from the check to the end: the same page shows every state. */
export function ImportView({ job, abilities }: { job: ImportJob; abilities: ImportAbilities }) {
  const { counts } = job;
  const working = isWorking(job);
  const message = importMessage(job);
  const hasResults = !working && job.checked_at !== null;
  return (
    <div className='flex max-w-5xl flex-col gap-6'>
      <ImportSteps current={currentStep(job)} />
      {working && <ImportProgress job={job} />}
      {message && (
        <AuthBanner tone={message.tone}>
          <p>
            <strong>{message.title}</strong> {message.text}
          </p>
        </AuthBanner>
      )}
      {hasResults && (
        <>
          <ImportTiles job={job} />
          {job.has_error_file && <ErrorFileRow job={job} />}
          {(counts.unchanged > 0 || job.ignored_columns.length > 0) && (
            <div className='text-muted-foreground flex flex-col gap-1 text-sm'>
              {counts.unchanged > 0 && (
                <p>
                  {productsCount(counts.unchanged)} {counts.unchanged === 1 ? 'is' : 'are'} the same
                  as in the catalog, so nothing happens with{' '}
                  {counts.unchanged === 1 ? 'it' : 'them'}.
                </p>
              )}
              {job.ignored_columns.length > 0 && (
                <p className='break-words'>
                  Columns we don&apos;t know are skipped: {job.ignored_columns.join(', ')}.
                </p>
              )}
            </div>
          )}
          <ImportResults job={job} linkProducts={abilities.canViewProducts} />
        </>
      )}
      <ImportFileCard job={job} />
      <ImportButtons job={job} abilities={abilities} />
    </div>
  );
}
