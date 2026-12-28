'use client';

import { memo, useState } from 'react';
import { Input } from '@kiranamart/ui-web';
import { formatWhen } from '@/features/audit-log/lib/format';
import { PackSizePicture } from '@/features/pricing/shared/components/pack-size-cell';
import { stockName } from '../../shared/lib/text';
import { LEVEL_PROBLEM, readPieces } from '../../shared/schemas/pieces';
import type { CountLine } from '../../types';
import type { Entries } from '../hooks/use-counting';

export const countFieldId = (lineId: string) => `counted-${lineId}`;

/** One product: a big number field, saved as soon as it is left. */
export const CountLineRow = memo(function CountLineRow({
  line,
  entry,
  readOnly,
  onSave,
  onWrong,
  onForget,
  onNext
}: {
  line: CountLine;
  entry: Entries[string] | undefined;
  readOnly: boolean;
  onSave: (lineId: string, counted: number | null) => void;
  onWrong: (lineId: string, text: string, message: string) => void;
  onForget: (lineId: string) => void;
  /** Enter: back to the search box, for the next scan. */
  onNext: () => void;
}) {
  const saved = line.counted === null ? '' : String(line.counted);
  const known =
    entry === undefined
      ? saved
      : entry.state === 'wrong'
        ? entry.text
        : entry.counted === null
          ? ''
          : String(entry.counted);
  // Null = nobody types here now.
  const [typed, setTyped] = useState<string | null>(null);
  const name = stockName(line.pack_size);
  const wrong = entry?.state === 'wrong' ? entry.message : null;
  const id = countFieldId(line.id);

  function leave() {
    const text = typed?.trim();
    setTyped(null);
    if (text === undefined || text === known) return;
    if (text === '') {
      // Nothing was sent for it, so there is nothing to take back.
      const untouched = line.counted === null && (!entry || entry.state === 'wrong');
      return untouched ? onForget(line.id) : onSave(line.id, null);
    }
    const pieces = readPieces(text);
    if (pieces === null) onWrong(line.id, text, LEVEL_PROBLEM);
    else onSave(line.id, pieces);
  }

  return (
    <li className='flex flex-col gap-1.5 rounded-lg border p-3'>
      <div className='flex items-center gap-3'>
        {line.pack_size && <PackSizePicture packSize={line.pack_size} className='size-10' />}
        <label htmlFor={id} className='flex min-w-0 flex-1 flex-col text-sm'>
          <strong className='font-medium break-words'>{name}</strong>
          <span className='text-muted-foreground text-xs'>
            {line.pack_size?.barcode ?? line.pack_size?.sku}
          </span>
        </label>
        {line.counted_by_name && line.counted_at && (
          <span className='text-muted-foreground hidden text-xs sm:block'>
            Counted {formatWhen(line.counted_at)} by {line.counted_by_name}
          </span>
        )}
        <Input
          id={id}
          aria-label={`Counted, ${name}`}
          aria-invalid={wrong !== null || undefined}
          aria-describedby={wrong ? `${id}-error` : undefined}
          className='h-11 w-20 shrink-0 text-center text-base tabular-nums sm:w-28 md:text-base'
          inputMode='numeric'
          autoComplete='off'
          placeholder='Count'
          maxLength={6}
          readOnly={readOnly}
          value={typed ?? known}
          onFocus={(e) => e.target.select()}
          onChange={(e) => setTyped(e.target.value)}
          onBlur={leave}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return;
            e.preventDefault();
            // Moves the focus, which saves the number.
            onNext();
          }}
        />
      </div>
      {wrong && (
        <p id={`${id}-error`} role='alert' className='text-destructive text-right text-xs'>
          {wrong}
        </p>
      )}
    </li>
  );
});
