'use client';

import { useState } from 'react';
import { Button, toast } from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { formatWhen } from '@/features/audit-log/lib/format';
import { formatPaise } from '@/features/products/lib/money';
import { storeName } from '@/features/pricing/shared/lib/pack-size';
import { toProblem, type Problem } from '@/features/vendor-applications/lib/problems';
import { ApiError } from '@/lib/api/api-error';
import { BigNumbers } from '../../shared/components/big-numbers';
import { FactList } from '../../shared/components/fact-list';
import { RejectForm } from '../../shared/components/reject-form';
import { StockHead } from '../../shared/components/stock-head';
import type { AdjustmentDetail, InventoryAbilities } from '../../types';
import { useApproveAdjustment } from '../api/use-approve-adjustment';
import { useRejectAdjustment } from '../api/use-reject-adjustment';
import { useReverseAdjustment } from '../api/use-reverse-adjustment';
import { REASON_LABELS } from '../lib/reasons';
import { AdjustmentStatusBadge } from './adjustment-status-badge';

const count = (n: number) => n.toLocaleString('en-IN');
const FAILED = 'Your decision was not saved. Try again.';

export function AdjustmentDetails({
  detail,
  abilities,
  onOutdated,
  onClose
}: {
  detail: AdjustmentDetail;
  abilities: InventoryAbilities;
  /** Somebody else was first: load it again. */
  onOutdated: () => void;
  onClose: () => void;
}) {
  const { adjustment, on_hand_after: after, same_reason: same, is_yours: own } = detail;
  const { stock_item: stock, quantity, status } = adjustment;
  const approve = useApproveAdjustment();
  const reject = useRejectAdjustment();
  const reverse = useReverseAdjustment();
  const [rejecting, setRejecting] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [outdated, setOutdated] = useState<string | null>(null);

  const waiting = status === 'waiting' && outdated === null;
  const mayDecide = waiting && abilities.canApproveAdjustments && (!own || abilities.isSuperAdmin);
  const out = quantity < 0;
  const saving = approve.isPending || reject.isPending || reverse.isPending;

  function refused(error: unknown) {
    if (error instanceof ApiError && error.code === 'ADJUSTMENT_ALREADY_DECIDED') {
      setRejecting(false);
      setOutdated(error.message);
      onOutdated();
    } else setProblem(toProblem(error, FAILED));
  }
  const done = (text: string) => {
    toast.success(text);
    onClose();
  };

  return (
    <div className='flex flex-1 flex-col gap-5'>
      <StockHead
        packSize={stock.pack_size}
        place={`${storeName(stock.store)} · ${adjustment.number}`}
      >
        <span>
          <AdjustmentStatusBadge status={status} />
        </span>
      </StockHead>
      {outdated && <AuthBanner tone='warning'>{outdated}</AuthBanner>}
      {problem && (
        <AuthBanner tone='error' requestId={problem.requestId}>
          {problem.message}
        </AuthBanner>
      )}
      {waiting && own && (
        <AuthBanner tone='info'>
          <p>
            <strong>You made this adjustment.</strong>{' '}
            {abilities.isSuperAdmin
              ? 'As a super admin you may approve it yourself. The audit log says so.'
              : 'Somebody else has to approve it, for example a city head or an admin.'}
          </p>
        </AuthBanner>
      )}
      <BigNumbers
        numbers={[
          [out ? 'Take out' : 'Add', count(Math.abs(quantity))],
          [
            adjustment.value_basis === 'mrp' ? 'Value at MRP' : 'Value',
            adjustment.value_paise === null ? 'Not known' : formatPaise(adjustment.value_paise)
          ]
        ]}
      />
      <FactList
        facts={[
          ['Why', REASON_LABELS[adjustment.reason]],
          ['Note', adjustment.note],
          ['Made by', `${adjustment.created_by_name}, ${formatWhen(adjustment.created_at)}`],
          ['Now', `${count(stock.on_hand)} on hand, ${count(stock.reserved)} reserved`],
          ['After', waiting && after !== null ? `${count(after)} on hand` : null],
          [
            status === 'rejected' ? 'Rejected by' : 'Approved by',
            adjustment.decided_by_name &&
              `${adjustment.decided_by_name}${adjustment.decided_at ? `, ${formatWhen(adjustment.decided_at)}` : ''}`
          ],
          ['Why not', adjustment.decision_note],
          [
            'Reversed by',
            adjustment.reversed_by_name &&
              `${adjustment.reversed_by_name}${adjustment.reversed_at ? `, ${formatWhen(adjustment.reversed_at)}` : ''}`
          ]
        ]}
      />
      {rejecting ? (
        <RejectForm
          name='Reject adjustment'
          label='Why not'
          hint={`${adjustment.created_by_name} sees this text`}
          placeholder='For example: please send the bags back to the supplier'
          confirmLabel='Reject'
          backLabel='Back'
          saving={reject.isPending}
          onBack={() => setRejecting(false)}
          onReject={(reason) => {
            setProblem(null);
            reject.mutate(
              { id: adjustment.id, reason },
              { onSuccess: () => done(`${adjustment.number} was rejected`), onError: refused }
            );
          }}
        />
      ) : (
        <>
          {waiting && (
            <p className='text-muted-foreground text-sm'>
              {REASON_LABELS[adjustment.reason]} goods of this store in the last {same.days} days:{' '}
              {formatPaise(same.value_paise)}.
            </p>
          )}
          {status === 'saved' && abilities.canAdjust && (
            <p className='text-muted-foreground text-sm'>
              A saved adjustment can&apos;t be changed. Reverse makes a second movement that{' '}
              {out ? 'adds' : 'takes out'} the {count(Math.abs(quantity))} again. Both stay in the
              list.
            </p>
          )}
          <div className='bg-popover sticky bottom-0 mt-auto flex flex-col gap-3 border-t py-4 sm:flex-row'>
            {buttons()}
          </div>
        </>
      )}
    </div>
  );

  function buttons() {
    if (mayDecide) {
      return (
        <>
          <Button
            type='button'
            loading={approve.isPending}
            disabled={saving}
            onClick={() => {
              setProblem(null);
              approve.mutate(adjustment.id, {
                onSuccess: ({ adjustment: saved }) =>
                  done(`Approved. ${count(saved.stock_item.on_hand)} on hand`),
                onError: refused
              });
            }}
          >
            {approve.isPending ? 'Approving…' : 'Approve'}
          </Button>
          <Button
            type='button'
            variant='outline'
            disabled={saving}
            onClick={() => setRejecting(true)}
          >
            Reject…
          </Button>
        </>
      );
    }
    return (
      <>
        {status === 'saved' && abilities.canAdjust && (
          <Button
            type='button'
            variant='outline'
            loading={reverse.isPending}
            onClick={() => {
              setProblem(null);
              reverse.mutate(adjustment.id, {
                onSuccess: ({ adjustment: saved }) =>
                  done(`Reversed. ${count(saved.stock_item.on_hand)} on hand`),
                onError: (error) => setProblem(toProblem(error, 'It was not reversed. Try again.'))
              });
            }}
          >
            {reverse.isPending ? 'Reversing…' : 'Reverse'}
          </Button>
        )}
        <Button type='button' variant='outline' disabled={saving} onClick={onClose}>
          Close
        </Button>
      </>
    );
  }
}
