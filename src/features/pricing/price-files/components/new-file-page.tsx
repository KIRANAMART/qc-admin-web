'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@kiranamart/ui-web';
import PageContainer from '@/components/layout/page-container';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { ChosenFile } from '@/features/catalog-import/components/chosen-file';
import { FileDropZone } from '@/features/catalog-import/components/file-drop-zone';
import { useFileUpload } from '@/features/catalog-import/hooks/use-file-upload';
import { openCsv, type CsvFile } from '@/features/catalog-import/lib/csv-file';
import { useWarnBeforeUnload } from '@/features/media/hooks/use-warn-before-unload';
import { PRICE_FILES_PATH, priceFileHref } from '../../shared/lib/paths';
import type { PriceFile } from '../../types';
import { applyFile } from '../api/apply-file';
import { sendPriceFile } from '../api/send-price-file';
import { columnsProblem } from '../lib/columns';
import { FileSteps } from './file-steps';
import { FileTips } from './file-tips';

/** Step 1 of PRC-W1.2: pick the file. A wrong one is told before it is sent. */
export function NewFilePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [chosen, setChosen] = useState<CsvFile | null>(null);
  const [wrong, setWrong] = useState<{ name: string; text: string } | null>(null);
  const upload = useFileUpload<PriceFile>({
    onSent: (file) => {
      applyFile(queryClient, file);
      router.push(priceFileHref(file.number));
    }
  });
  const sending = upload.progress !== null;
  useWarnBeforeUnload(sending);

  async function choose(file: File) {
    upload.clearProblem();
    const opened = await openCsv(file);
    const text = 'problem' in opened ? opened.problem : columnsProblem(opened);
    setChosen(text === null && !('problem' in opened) ? opened : null);
    setWrong(text === null ? null : { name: file.name, text });
  }

  return (
    <PageContainer pageTitle='Upload a file' pageDescription='Nothing is saved before you say so.'>
      <div className='flex max-w-3xl flex-col gap-6'>
        <FileSteps current={1} />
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
        {wrong && (
          <AuthBanner tone='error'>
            <p>
              <strong className='break-all'>{wrong.name} can&apos;t be used.</strong> {wrong.text}
            </p>
          </AuthBanner>
        )}
        <FileTips />
        <div className='flex flex-col gap-3 border-t pt-4 sm:flex-row'>
          <Button
            type='button'
            loading={sending}
            disabled={!chosen || sending}
            onClick={() =>
              chosen && void upload.run((options) => sendPriceFile(chosen.file, options))
            }
          >
            {sending ? 'Uploading…' : 'Check file'}
          </Button>
          <Button
            type='button'
            variant='outline'
            disabled={sending}
            onClick={() => router.push(PRICE_FILES_PATH)}
          >
            Cancel
          </Button>
        </div>
      </div>
    </PageContainer>
  );
}
