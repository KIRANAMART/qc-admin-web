'use client';

import { useEffect, useState } from 'react';
import { toast } from '@kiranamart/ui-web';
import { ConfirmDialog } from '@/features/stores/components/confirm-dialog';
import { toProblem } from '@/features/vendor-applications/lib/problems';
import type { PriceRuleLine, RulePreview } from '../../types';
import { usePreviewRule } from '../api/use-preview-rule';
import { useUpdateRule } from '../api/use-update-rule';
import { givenUpText, previewLines, ruleTitle } from '../lib/rule-text';
import { switchedBody } from '../schemas/price-rule';

/** Switch on or off, and which rule takes over. */
export function SwitchRuleDialog({ rule, onClose }: { rule: PriceRuleLine; onClose: () => void }) {
  const on = !rule.active;
  const check = usePreviewRule();
  const update = useUpdateRule();
  const [preview, setPreview] = useState<RulePreview | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const { mutateAsync } = check;

  useEffect(() => {
    let gone = false;
    mutateAsync({ body: switchedBody(rule, on), ruleId: rule.id }).then(
      (answer) => !gone && setPreview(answer),
      (error: unknown) =>
        !gone && setProblem(toProblem(error, "Couldn't work out what changes. Try again.").message)
    );
    return () => {
      gone = true;
    };
  }, [mutateAsync, on, rule]);

  const lines = preview && (on ? previewLines(preview) : [givenUpText(preview)]);
  return (
    <ConfirmDialog
      open
      title={on ? 'Switch this rule on?' : 'Switch this rule off?'}
      confirmLabel={problem ? 'Close' : on ? 'Switch on' : 'Switch off'}
      saving={update.isPending || (!preview && !problem)}
      onCancel={onClose}
      onConfirm={() => {
        if (problem) return onClose();
        update.mutate(
          { rule, body: switchedBody(rule, on) },
          {
            onSuccess: () => {
              toast.success(`${ruleTitle(rule)} is ${on ? 'on' : 'off'}`);
              onClose();
            },
            onError: (error) =>
              setProblem(toProblem(error, 'The rule was not changed. Try again.').message)
          }
        );
      }}
    >
      <strong className='block'>{ruleTitle(rule)}</strong>
      {problem ? (
        <span role='alert' className='mt-2 block'>
          {problem}
        </span>
      ) : lines ? (
        (lines.length > 0 ? lines : ['No price changes now.']).map((line) => (
          <span key={line} className='mt-2 block'>
            {line}
          </span>
        ))
      ) : (
        <span role='status' className='mt-2 block'>
          Working out what changes…
        </span>
      )}
    </ConfirmDialog>
  );
}
