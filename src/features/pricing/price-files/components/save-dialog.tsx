'use client';

import { useId, useState } from 'react';
import { Checkbox, Label } from '@kiranamart/ui-web';
import { QuestionDialog } from '@/features/catalog-import/components/question-dialog';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import type { PriceFile } from '../../types';
import { useStartPriceFile } from '../api/use-start-price-file';
import { countsOf, pricesCount } from '../lib/file-state';

/** The last question. The tick is there only when something is unusual. */
export function SaveDialog({ file, onClose }: { file: PriceFile; onClose: () => void }) {
  const id = useId();
  const start = useStartPriceFile(file);
  const [looked, setLooked] = useState(false);
  const [missing, setMissing] = useState(false);
  const { change, up, down, first, look_again: unusual, left_out_lines: left } = countsOf(file);
  const moves = [
    down > 0 && `${down.toLocaleString('en-IN')} go down`,
    up > 0 && `${up.toLocaleString('en-IN')} go up`,
    first > 0 && `${first.toLocaleString('en-IN')} get a first price`
  ].filter((text) => text !== false);
  return (
    <QuestionDialog
      open
      title={`Save ${pricesCount(change)}?`}
      description='They count for new orders at once.'
      yes={`Save ${pricesCount(change)}`}
      no='Cancel'
      busy={start.isPending}
      onNo={onClose}
      onYes={() => {
        if (unusual > 0 && !looked) return setMissing(true);
        start.mutate(looked, { onSettled: onClose });
      }}
    >
      <ul className='flex list-disc flex-col gap-1.5 pl-5 text-sm'>
        {moves.length > 0 && <li>{moves.join(', ')}.</li>}
        {unusual > 0 && (
          <li>
            {countOf(unusual, 'price looks', 'prices look')} unusual: below the buying cost, or far
            from today&apos;s price.
          </li>
        )}
        {left > 0 && (
          <li>
            {countOf(left, 'row')} with a problem {left === 1 ? 'is' : 'are'} left out.
          </li>
        )}
      </ul>
      {unusual > 0 && (
        <div className='flex flex-col gap-1.5'>
          <div className='flex items-center gap-2'>
            <Checkbox
              id={id}
              checked={looked}
              aria-invalid={missing || undefined}
              aria-describedby={missing ? `${id}-problem` : undefined}
              onCheckedChange={(checked) => {
                setLooked(checked === true);
                setMissing(false);
              }}
            />
            <Label htmlFor={id}>
              I looked at the {unusual === 1 ? 'unusual price' : `${unusual} unusual prices`}
            </Label>
          </div>
          {missing && (
            <p id={`${id}-problem`} role='alert' className='text-destructive text-sm'>
              Look at them in the tab &quot;Look again&quot; first, then tick this.
            </p>
          )}
        </div>
      )}
    </QuestionDialog>
  );
}
