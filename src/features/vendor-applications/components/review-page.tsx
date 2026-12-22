'use client';

import { useState } from 'react';
import { Button, toast } from '@kiranamart/ui-web';
import PageContainer from '@/components/layout/page-container';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { useIsMobile } from '@/hooks/use-mobile';
import { ApiError } from '@/lib/api/api-error';
import { handleApiError } from '@/lib/api/handle-api-error';
import { useMarkDocument } from '../api/use-mark-document';
import { useRevealBankAccount } from '../api/use-reveal-bank-account';
import { applicationName, firstToCheck } from '../lib/application';
import { formatDate } from '../lib/dates';
import { isOutdated, toProblem } from '../lib/problems';
import type { Decision, DocumentMark, VendorApplication } from '../types';
import type { AccountNumberState } from './account-number';
import { ApplicationStatusBadge } from './application-status-badge';
import { DecisionButtons } from './decision-buttons';
import { DecisionDialog } from './decision-dialog';
import { BusinessCard } from './business-card';
import { OwnerCard } from './owner-card';
import { BankCard } from './bank-card';
import { DeliveryCard } from './delivery-card';
import { ChecksCard } from './checks-card';
import { HistoryCard } from './history-card';
import { DocumentDialog } from './document-dialog';
import { DocumentViewer } from './document-viewer';
import { DocumentsCard } from './documents-card';
import type { MarkControls } from './mark-buttons';
import { ReviewBanner } from './review-banner';

/** VND-W1.2: check the files one by one, then approve, ask for changes or reject. */
export function ReviewPage({
  application,
  reloading,
  onReload
}: {
  application: VendorApplication;
  reloading: boolean;
  onReload: () => void;
}) {
  const isMobile = useIsMobile();
  const mark = useMarkDocument(application.id);
  const reveal = useRevealBankAccount(application.id);
  // Work goes on at the first unchecked file; after that only clicks change the file.
  const [selectedId, setSelectedId] = useState(() => firstToCheck(application)?.id ?? null);
  const [fullScreen, setFullScreen] = useState(false);
  const [decision, setDecision] = useState<Decision>('approve');
  const [deciding, setDeciding] = useState(false);
  /** Set when the backend is ahead of this page; locks every button until it is reloaded. */
  const [outdated, setOutdated] = useState<string | null>(null);

  const canOpenFiles = !application.private_masked;
  const canDecide = application.can_decide;
  const selected = application.documents.find((document) => document.id === selectedId);

  const onMark = (documentId: string, value: DocumentMark) =>
    mark.mutate(
      { documentId, mark: value },
      {
        onError: (error) => {
          if (isOutdated(error)) return setOutdated(error.message);
          if (error instanceof ApiError && error.status === 404) {
            return setOutdated('This file is not the newest one any more.');
          }
          if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
            return void handleApiError(error, undefined, 'mutation');
          }
          const { message, requestId } = toProblem(error, "Couldn't save the mark. Try again.");
          toast.error(message, { description: requestId && `Request id: ${requestId}` });
        }
      }
    );

  const accountNumber: AccountNumberState = {
    full: reveal.data ?? null,
    loading: reveal.isPending,
    onShow: canOpenFiles ? () => reveal.mutate() : undefined
  };
  const marks: MarkControls = {
    enabled: canDecide && outdated === null,
    saving: mark.isPending,
    onMark
  };
  const onSelect = (documentId: string) => {
    setSelectedId(documentId);
    if (isMobile) setFullScreen(true);
  };
  const buttons = canDecide && (
    <DecisionButtons
      application={application}
      locked={outdated !== null}
      stacked={isMobile}
      onDecide={(next) => {
        setDecision(next);
        setDeciding(true);
      }}
    />
  );
  const { city } = application.business;

  const documents = (
    <DocumentsCard
      application={application}
      selectedId={isMobile || !canOpenFiles ? null : selectedId}
      onSelect={onSelect}
    />
  );
  const business = <BusinessCard application={application} />;
  const owner = <OwnerCard application={application} />;
  const bank = <BankCard application={application} accountNumber={accountNumber} />;
  const delivery = <DeliveryCard application={application} />;
  const checks = <ChecksCard application={application} />;
  const history = <HistoryCard application={application} />;

  return (
    <PageContainer
      pageTitle={applicationName(application)}
      pageDescription={[
        application.number,
        city.name,
        application.submitted_at && `Submitted ${formatDate(application.submitted_at)}`
      ]
        .filter(Boolean)
        .join(' · ')}
      pageHeaderAction={!isMobile && buttons ? buttons : undefined}
    >
      <div className='flex flex-col gap-4'>
        <div>
          <ApplicationStatusBadge application={application} />
        </div>
        {outdated ? (
          <AuthBanner tone='warning'>
            <strong>{outdated}</strong> Your last action was not saved.{' '}
            <Button
              variant='link'
              size='sm'
              className='h-auto px-0'
              loading={reloading}
              onClick={onReload}
            >
              Reload
            </Button>
          </AuthBanner>
        ) : (
          <ReviewBanner application={application} />
        )}

        {canOpenFiles ? (
          <>
            <div className='grid items-start gap-4 lg:grid-cols-[20rem_minmax(0,1fr)]'>
              <div className='flex min-w-0 flex-col gap-4'>
                {documents}
                {business}
              </div>
              {!isMobile && selected && (
                <DocumentViewer
                  application={application}
                  document={selected}
                  accountNumber={accountNumber}
                  marks={marks}
                  onFullScreen={() => setFullScreen(true)}
                />
              )}
            </div>
            <div className='grid items-start gap-4 lg:grid-cols-2'>
              <div className='flex min-w-0 flex-col gap-4'>
                {owner}
                {bank}
                {delivery}
              </div>
              <div className='flex min-w-0 flex-col gap-4'>
                {checks}
                {history}
              </div>
            </div>
          </>
        ) : (
          // View only: no files, so the details stand beside the list.
          <div className='grid items-start gap-4 lg:grid-cols-[20rem_minmax(0,1fr)]'>
            <div className='flex min-w-0 flex-col gap-4'>
              {documents}
              {business}
            </div>
            <div className='flex min-w-0 flex-col gap-4'>
              {owner}
              {bank}
              {delivery}
              {checks}
              {history}
            </div>
          </div>
        )}
        {isMobile && buttons}
      </div>

      {selected && canOpenFiles && (
        <DocumentDialog
          application={application}
          document={selected}
          accountNumber={accountNumber}
          marks={marks}
          outdated={outdated}
          onSelect={setSelectedId}
          open={fullScreen}
          onOpenChange={setFullScreen}
        />
      )}
      {canDecide && (
        <DecisionDialog
          application={application}
          decision={decision}
          open={deciding}
          onOpenChange={setDeciding}
          onOutdated={setOutdated}
        />
      )}
    </PageContainer>
  );
}
