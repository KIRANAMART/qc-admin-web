'use client';

import { Button, Dialog, DialogContent, DialogHeader, DialogTitle } from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { useFileView } from '../hooks/use-file-view';
import { useOpenedFile } from '../hooks/use-opened-file';
import { DOCUMENT_LABELS } from '../lib/labels';
import type { VendorApplicationDocument } from '../types';
import { CompareList } from './compare-list';
import type { DocumentProps } from './document-viewer';
import { FileStage } from './file-stage';
import { FileToolbar } from './file-toolbar';
import { MarkButtons } from './mark-buttons';

interface Props extends DocumentProps {
  onSelect: (documentId: string) => void;
  /** Why marking stopped working, when the page is outdated. */
  outdated: string | null;
}

/** VND-W1.2 "Full screen file": over the whole page on phones, a large dialog elsewhere. */
export function DocumentDialog({
  open,
  onOpenChange,
  ...props
}: Props & { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='flex h-dvh max-w-none flex-col max-md:rounded-none sm:max-w-none md:h-[90dvh] md:w-[min(64rem,calc(100%-2rem))]'>
        <DialogBody {...props} />
      </DialogContent>
    </Dialog>
  );
}

function DialogBody({ application, document, accountNumber, marks, onSelect, outdated }: Props) {
  const opened = useOpenedFile(application.id, document.id);
  const pages = opened.file?.pages ?? 1;
  const controls = useFileView(document.id, pages);
  const label = DOCUMENT_LABELS[document.type];
  const position = application.documents.findIndex(({ id }) => id === document.id);
  return (
    <>
      <DialogHeader className='pr-8'>
        <DialogTitle className='flex flex-wrap items-baseline gap-2'>
          {label}
          <span className='text-muted-foreground text-sm font-normal'>
            {position + 1} of {application.documents.length}
          </span>
        </DialogTitle>
      </DialogHeader>
      {opened.file && <FileToolbar controls={controls} pages={pages} />}
      <FileStage opened={opened} view={controls.view} label={label} className='min-h-40 flex-1' />
      <div className='grid items-end gap-4 md:grid-cols-[minmax(0,1fr)_18rem]'>
        <CompareList application={application} type={document.type} accountNumber={accountNumber} />
        <div className='flex flex-col gap-3'>
          {outdated && <AuthBanner tone='warning'>{outdated}</AuthBanner>}
          <MarkButtons document={document} fileOpened={opened.file !== null} controls={marks} />
          <nav aria-label='Other files' className='flex justify-between gap-2'>
            <OtherFile
              document={application.documents[position - 1]}
              direction='previous'
              onSelect={onSelect}
            />
            <OtherFile
              document={application.documents[position + 1]}
              direction='next'
              onSelect={onSelect}
            />
          </nav>
        </div>
      </div>
    </>
  );
}

function OtherFile({
  document,
  direction,
  onSelect
}: {
  document: VendorApplicationDocument | undefined;
  direction: 'previous' | 'next';
  onSelect: (documentId: string) => void;
}) {
  if (!document) return <span />;
  return (
    <Button variant='link' className='px-0' onClick={() => onSelect(document.id)}>
      {direction === 'previous' && <Icons.chevronLeft aria-hidden='true' />}
      {DOCUMENT_LABELS[document.type]}
      {direction === 'next' && <Icons.chevronRight aria-hidden='true' />}
    </Button>
  );
}
