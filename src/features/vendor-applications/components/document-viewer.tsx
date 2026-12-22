'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@kiranamart/ui-web';
import { useFileView } from '../hooks/use-file-view';
import { useOpenedFile } from '../hooks/use-opened-file';
import { DOCUMENT_LABELS } from '../lib/labels';
import type { VendorApplication, VendorApplicationDocument } from '../types';
import type { AccountNumberState } from './account-number';
import { CompareList } from './compare-list';
import { FileStage } from './file-stage';
import { FileToolbar } from './file-toolbar';
import { MarkButtons, type MarkControls } from './mark-buttons';

export interface DocumentProps {
  application: VendorApplication;
  document: VendorApplicationDocument;
  accountNumber: AccountNumberState;
  marks: MarkControls;
}

/** The open file beside the list, from 768 px up. Phones use DocumentDialog. */
export function DocumentViewer({
  application,
  document,
  accountNumber,
  marks,
  onFullScreen
}: DocumentProps & { onFullScreen: () => void }) {
  const opened = useOpenedFile(application.id, document.id);
  const pages = opened.file?.pages ?? 1;
  const controls = useFileView(document.id, pages);
  const label = DOCUMENT_LABELS[document.type];
  return (
    <Card role='region' aria-label='Open file'>
      <CardHeader className='flex flex-wrap items-center justify-between gap-2'>
        <CardTitle>{label}</CardTitle>
        {opened.file && (
          <FileToolbar controls={controls} pages={pages} onFullScreen={onFullScreen} />
        )}
      </CardHeader>
      <CardContent className='flex flex-col gap-4'>
        <FileStage opened={opened} view={controls.view} label={label} className='h-96' />
        <CompareList application={application} type={document.type} accountNumber={accountNumber} />
        <MarkButtons document={document} fileOpened={opened.file !== null} controls={marks} />
      </CardContent>
    </Card>
  );
}
