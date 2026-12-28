'use client';

import { Button, Spinner } from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { formatWhen } from '@/features/audit-log/lib/format';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import type { PriceFile, PricingAbilities } from '../../types';
import { useOpenPriceFile } from '../api/use-open-price-file';
import { countsOf, currentStep, fileMessage, isWorking, pricesCount } from '../lib/file-state';
import { FileButtons } from './file-buttons';
import { FileResults } from './file-results';
import { FileSteps } from './file-steps';
import { FileTiles } from './file-tiles';

/** One price file, from the check to the end: the same page shows every state. */
export function FileView({ file, abilities }: { file: PriceFile; abilities: PricingAbilities }) {
  const open = useOpenPriceFile(file.id);
  const working = isWorking(file);
  const message = fileMessage(file);
  return (
    <div className='flex max-w-5xl flex-col gap-6'>
      <FileSteps current={currentStep(file)} />
      {working && <Working file={file} />}
      {message && (
        <AuthBanner tone={message.tone}>
          <p>
            <strong>{message.title}</strong> {message.text}
          </p>
        </AuthBanner>
      )}
      {!working && file.checked_at !== null && file.counts && (
        <>
          <FileTiles file={file} />
          {file.has_error_file && (
            <div className='flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4'>
              <Button
                type='button'
                variant='outline'
                loading={open.isPending && open.variables === 'errors'}
                onClick={() => open.mutate('errors')}
              >
                Download error file
              </Button>
              <p className='text-muted-foreground text-sm'>
                Only the rows that are left out, with the reason. Correct them there and upload that
                file.
              </p>
            </div>
          )}
          <FileResults file={file} />
        </>
      )}
      <InfoCard
        title='File'
        action={
          file.has_file ? (
            <Button
              type='button'
              variant='link'
              loading={open.isPending && open.variables === 'original'}
              onClick={() => open.mutate('original')}
            >
              Download original
            </Button>
          ) : undefined
        }
      >
        <p className='text-sm break-all'>
          {file.file_name}
          {file.rows > 0 && `, ${countOf(file.rows, 'row')}`}
        </p>
        <p className='text-muted-foreground text-sm'>
          {file.created_by_name}, {formatWhen(file.created_at)}
        </p>
      </InfoCard>
      <FileButtons file={file} abilities={abilities} />
    </div>
  );
}

/** The backend counts when it is done, so there is no percentage. */
function Working({ file }: { file: PriceFile }) {
  const saving = file.status === 'running';
  return (
    <div role='status' className='flex flex-col gap-2 rounded-lg border p-4'>
      <strong className='flex items-center gap-2'>
        <Spinner aria-hidden='true' />
        {saving
          ? `Saving ${pricesCount(countsOf(file).change)}…`
          : file.rows > 0
            ? `Checking ${countOf(file.rows, 'row')}…`
            : 'Reading the file…'}
      </strong>
      <p className='text-muted-foreground text-sm'>
        {saving
          ? 'You can leave this page, saving goes on. You get an email when it is done.'
          : 'Nothing is saved yet. You can leave this page and come back from the list of files.'}
      </p>
    </div>
  );
}
