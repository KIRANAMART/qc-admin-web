'use client';

import { useState } from 'react';
import { toast } from '@kiranamart/ui-web';
import { ConfirmDialog } from '@/features/stores/components/confirm-dialog';
import { toProblem } from '@/features/vendor-applications/lib/problems';
import { ApiError } from '@/lib/api/api-error';
import type { PriceRuleLine } from '../../types';
import { useDeleteRule } from '../api/use-delete-rule';
import { useRuleRemoval } from '../api/use-rule-removal';
import { givenUpText, ruleTitle } from '../lib/rule-text';

/** Deleting never takes a product off sale; the question says where its prices go. */
export function DeleteRuleDialog({ rule, onClose }: { rule: PriceRuleLine; onClose: () => void }) {
  const removal = useRuleRemoval(rule);
  const remove = useDeleteRule();
  const [problem, setProblem] = useState<string | null>(null);
  const loadProblem =
    removal.isError &&
    toProblem(removal.error, "Couldn't work out what changes. Try again.").message;
  const text = problem ?? loadProblem;
  return (
    <ConfirmDialog
      open
      title='Delete this rule?'
      confirmLabel={text ? 'Close' : 'Delete rule'}
      destructive={!text}
      saving={remove.isPending || removal.isPending}
      onCancel={onClose}
      onConfirm={() => {
        if (text) return onClose();
        remove.mutate(rule.id, {
          onSuccess: () => {
            toast.success(`${ruleTitle(rule)} was deleted`);
            onClose();
          },
          onError: (error) => {
            // Someone else deleted it first: the list is loaded again, nothing left to do.
            if (error instanceof ApiError && error.status === 404) return onClose();
            setProblem(toProblem(error, 'The rule was not deleted. Try again.').message);
          }
        });
      }}
    >
      <strong className='block'>{ruleTitle(rule)}</strong>
      {text ? (
        <span role='alert' className='mt-2 block'>
          {text}
        </span>
      ) : removal.data ? (
        <>
          <span className='mt-2 block'>{givenUpText(removal.data)}</span>
          {removal.data.without_rule > 0 && (
            <span className='mt-2 block'>
              New products here will have no price until you set one.
            </span>
          )}
        </>
      ) : (
        <span role='status' className='mt-2 block'>
          Working out what changes…
        </span>
      )}
    </ConfirmDialog>
  );
}
