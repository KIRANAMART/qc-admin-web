'use client';

import Image from 'next/image';
import { useState } from 'react';
import { Button, Checkbox, Field, FieldLabel, toast } from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { formatWhen } from '@/features/audit-log/lib/format';
import { FormSkeleton } from '@/features/catalog-masters/shared/components/form-skeleton';
import { MasterPanel } from '@/features/catalog-masters/shared/components/master-panel';
import { PanelProblem } from '@/features/catalog-masters/shared/components/panel-problem';
import { formatPaise } from '@/features/products/lib/money';
import { toProblem, type Problem } from '@/features/vendor-applications/lib/problems';
import { ApiError } from '@/lib/api/api-error';
import { packSizeName } from '../../shared/lib/pack-size';
import type { MrpRequest } from '../../types';
import { useApproveMrpRequest } from '../api/use-approve-mrp-request';
import { useMrpRequest } from '../api/use-mrp-request';
import { REJECT_REASONS } from '../schemas/reject-mrp';
import { RejectMrpForm } from './reject-mrp-form';

/** "Check new MRP": the photo of the pack beside the MRP asked for. */
export function MrpRequestPanel({ id, onClose }: { id: string | null; onClose: () => void }) {
  return (
    <MasterPanel
      open={id !== null}
      title='Check new MRP'
      description='The printed MRP counts, not what the vendor typed.'
      onClose={onClose}
    >
      {id && <Loaded key={id} id={id} onClose={onClose} />}
    </MasterPanel>
  );
}

function Loaded({ id, onClose }: { id: string; onClose: () => void }) {
  const query = useMrpRequest(id);
  const [outdated, setOutdated] = useState<string | null>(null);
  if (query.data) {
    return (
      <Request
        request={query.data}
        outdated={outdated}
        onOutdated={(text) => {
          setOutdated(text);
          void query.refetch();
        }}
        onClose={onClose}
      />
    );
  }
  if (query.isError) {
    return (
      <PanelProblem
        what='request'
        error={query.error}
        onRetry={() => void query.refetch()}
        onClose={onClose}
      />
    );
  }
  return <FormSkeleton label='Loading request' fields={3} />;
}

function Request({
  request,
  outdated,
  onOutdated,
  onClose
}: {
  request: MrpRequest;
  /** Someone else was first; what the backend said. */
  outdated: string | null;
  onOutdated: (text: string) => void;
  onClose: () => void;
}) {
  const approve = useApproveMrpRequest(request.id);
  const [read, setRead] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const name = request.pack_size ? packSizeName(request.pack_size) : 'Deleted product';
  const asked = formatPaise(request.mrp_paise);
  const waiting = request.status === 'waiting' && outdated === null;

  function refused(error: unknown) {
    if (error instanceof ApiError && error.code === 'MRP_REQUEST_DECIDED') {
      setRejecting(false);
      onOutdated(error.message);
    } else setProblem(toProblem(error, 'The request was not saved. Try again.'));
  }

  return (
    <div className='flex flex-1 flex-col gap-5'>
      {outdated && <AuthBanner tone='warning'>{outdated}</AuthBanner>}
      {problem && (
        <AuthBanner tone='error' requestId={problem.requestId}>
          {problem.message}
        </AuthBanner>
      )}
      <strong className='break-words'>{name}</strong>
      <dl className='flex gap-8'>
        {(
          [
            ['MRP before', formatPaise(request.old_mrp_paise)],
            ['MRP asked', asked]
          ] as const
        ).map(([label, value]) => (
          <div key={label}>
            <dt className='text-muted-foreground text-sm'>{label}</dt>
            <dd className='text-xl font-semibold tabular-nums'>{value}</dd>
          </div>
        ))}
      </dl>
      <figure className='flex flex-col gap-2 text-sm'>
        <a
          href={request.photo_url}
          target='_blank'
          rel='noopener noreferrer'
          className='self-start'
        >
          {/* A signed address of the storage, already in a fitting size. */}
          <Image
            src={request.photo_url}
            alt={`Pack of ${name}`}
            width={480}
            height={480}
            unoptimized
            className='bg-muted h-auto max-h-64 w-auto rounded-lg border object-contain'
          />
          <span className='text-primary mt-1 block font-medium'>Open large</span>
        </a>
        <figcaption className='text-muted-foreground'>
          {[request.vendor?.name, request.sent_by_name, formatWhen(request.sent_at)]
            .filter(Boolean)
            .join(', ')}
          {request.also_asked_by.length > 0 && (
            <span className='block'>Also asked by {request.also_asked_by.join(', ')}</span>
          )}
        </figcaption>
      </figure>
      {rejecting ? (
        <RejectMrpForm
          request={request}
          onBack={() => setRejecting(false)}
          onDone={onClose}
          onRefused={refused}
          onSend={() => setProblem(null)}
        />
      ) : waiting ? (
        <>
          <AuthBanner tone='warning'>
            <p>
              <strong>The MRP changes for everybody who sells this size.</strong> No price goes up
              by itself, because old packs still have {formatPaise(request.old_mrp_paise)} on them
              and may not be sold for more.
            </p>
          </AuthBanner>
          <Field orientation='horizontal'>
            <Checkbox
              id='mrp-read'
              checked={read}
              disabled={approve.isPending}
              onCheckedChange={(checked) => setRead(checked === true)}
            />
            <FieldLabel htmlFor='mrp-read'>I read {asked} on the photo</FieldLabel>
          </Field>
          <div className='bg-popover sticky bottom-0 mt-auto flex flex-col gap-3 border-t py-4 sm:flex-row'>
            <Button
              type='button'
              disabled={!read}
              loading={approve.isPending}
              onClick={() => {
                setProblem(null);
                approve.mutate(undefined, {
                  onSuccess: () => {
                    toast.success(`The MRP of ${name} is ${asked}`);
                    onClose();
                  },
                  onError: refused
                });
              }}
            >
              Approve {asked}
            </Button>
            <Button
              type='button'
              variant='outline'
              disabled={approve.isPending}
              onClick={() => setRejecting(true)}
            >
              Reject…
            </Button>
          </div>
        </>
      ) : (
        <>
          {request.status !== 'waiting' && <Decision request={request} />}
          <div className='mt-auto border-t py-4'>
            <Button type='button' variant='outline' onClick={onClose}>
              Close
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

function Decision({ request }: { request: MrpRequest }) {
  const { status, decided_by_name: by, decided_at: at, reject_reason: reason, message } = request;
  return (
    <AuthBanner tone={status === 'approved' ? 'success' : 'info'}>
      <p>
        <strong>
          {status === 'approved' ? 'Approved' : 'Rejected'}
          {by && ` by ${by}`}
          {at && `, ${formatWhen(at)}`}.
        </strong>{' '}
        {reason && `${REJECT_REASONS[reason]}.`} {message}
      </p>
    </AuthBanner>
  );
}
