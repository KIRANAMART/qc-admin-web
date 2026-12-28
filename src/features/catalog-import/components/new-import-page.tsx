'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@kiranamart/ui-web';
import PageContainer from '@/components/layout/page-container';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { useWarnBeforeUnload } from '@/features/media/hooks/use-warn-before-unload';
import { IMPORT_PATH } from '@/features/products/lib/paths';
import { useImportUpload } from '../hooks/use-import-upload';
import { columnsProblem, openCsv, type CsvFile } from '../lib/csv-file';
import { MODES } from '../lib/modes';
import { importHref } from '../lib/paths';
import type { ImportMode } from '../types';
import { ChosenFile } from './chosen-file';
import { FileDropZone } from './file-drop-zone';
import { ImportSteps } from './import-steps';
import { ImportTips } from './import-tips';
import { RadioCards } from './radio-cards';

/** Step 1 of CAT-W3.5: pick the file and what it should do. A wrong file is told before it is sent. */
export function NewImportPage() {
  const router = useRouter();
  const [mode, setMode] = useState<ImportMode>('add_new');
  const [chosen, setChosen] = useState<CsvFile | null>(null);
  const [wrongFile, setWrongFile] = useState<{ name: string; text: string } | null>(null);
  const upload = useImportUpload({ onSent: ({ number }) => router.push(importHref(number)) });
  const sending = upload.progress !== null;
  useWarnBeforeUnload(sending);

  async function choose(file: File) {
    upload.clearProblem();
    const opened = await openCsv(file);
    if ('problem' in opened) {
      setChosen(null);
      setWrongFile({ name: file.name, text: opened.problem });
    } else {
      setChosen(opened);
      setWrongFile(null);
    }
  }

  const missing = chosen && columnsProblem(chosen, mode);
  const problem = wrongFile ?? (missing ? { name: chosen.file.name, text: missing } : null);

  return (
    <PageContainer pageTitle='New import' pageDescription='Nothing is saved before you say so.'>
      <div className='flex max-w-3xl flex-col gap-6'>
        <ImportSteps current={1} />
        {upload.problem && (
          <AuthBanner tone='error' requestId={upload.problem.requestId}>
            {upload.problem.message}
          </AuthBanner>
        )}
        {chosen ? (
          <ChosenFile
            chosen={chosen}
            progress={upload.progress}
            onCancel={upload.cancel}
            onRemove={() => setChosen(null)}
          />
        ) : (
          <FileDropZone onFile={(file) => void choose(file)} />
        )}
        {problem && (
          <AuthBanner tone='error'>
            <p>
              <strong className='break-all'>{problem.name} can&apos;t be used.</strong>{' '}
              {problem.text}
            </p>
          </AuthBanner>
        )}
        <RadioCards
          legend='What should the file do?'
          options={MODES}
          value={mode}
          onChange={setMode}
          disabled={sending}
        />
        <ImportTips />
        <div className='flex flex-col gap-3 border-t pt-4 sm:flex-row'>
          <Button
            type='button'
            loading={sending}
            disabled={!chosen || !!problem || sending}
            onClick={() => chosen && void upload.send(chosen.file, mode)}
          >
            {sending ? 'Uploading…' : 'Check file'}
          </Button>
          <Button
            type='button'
            variant='outline'
            disabled={sending}
            onClick={() => router.push(IMPORT_PATH)}
          >
            Cancel
          </Button>
        </div>
      </div>
    </PageContainer>
  );
}
