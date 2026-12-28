'use client';

import { useState } from 'react';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { MasterPanel } from '@/features/catalog-masters/shared/components/master-panel';
import { toProblem, type Problem } from '@/features/vendor-applications/lib/problems';
import { RejectForm } from '../../shared/components/reject-form';
import type { StockCount } from '../../types';
import { useRejectCount } from '../api/use-reject-count';

/** For a count that was done badly. One wrong line is better counted again. */
export function RejectCountPanel({
  count,
  open,
  onDone,
  onError,
  onClose
}: {
  count: StockCount;
  open: boolean;
  onDone: () => void;
  /** True when the page deals with it, e.g. somebody else decided already. */
  onError: (error: unknown) => boolean;
  onClose: () => void;
}) {
  const reject = useRejectCount(count.id);
  const [problem, setProblem] = useState<Problem | null>(null);
  return (
    <MasterPanel
      open={open}
      title='Reject the whole count?'
      description={`No stock changes. ${count.created_by_name} sees your reason and can start a new count.`}
      onClose={() => !reject.isPending && onClose()}
    >
      <RejectForm
        name='Reject count'
        label='Why'
        hint='The people who counted have to know what to do'
        placeholder='For example: the second shelf is missing'
        confirmLabel='Reject count'
        backLabel='Cancel'
        saving={reject.isPending}
        onBack={onClose}
        onReject={(reason) => {
          setProblem(null);
          reject.mutate(reason, {
            onSuccess: onDone,
            onError: (error) => {
              if (!onError(error)) {
                setProblem(toProblem(error, 'Your decision was not saved. Try again.'));
              }
            }
          });
        }}
      >
        {problem && (
          <AuthBanner tone='error' requestId={problem.requestId}>
            {problem.message}
          </AuthBanner>
        )}
      </RejectForm>
    </MasterPanel>
  );
}
