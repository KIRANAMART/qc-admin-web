'use client';

import type { useCounting } from '../hooks/use-counting';
import type { CountLine } from '../../types';
import { CountLineRow } from './count-line-row';

/** The products in the order of the shelves. */
export function CountLines({
  lines,
  counting: { entries, save, refuse, forget },
  readOnly,
  onNext
}: {
  lines: CountLine[];
  counting: ReturnType<typeof useCounting>;
  readOnly: boolean;
  onNext: () => void;
}) {
  return (
    <ul aria-label='Products to count' className='flex flex-col gap-2'>
      {lines.map((line) => (
        <CountLineRow
          key={line.id}
          line={line}
          entry={entries[line.id]}
          readOnly={readOnly}
          onSave={save}
          onWrong={refuse}
          onForget={forget}
          onNext={onNext}
        />
      ))}
    </ul>
  );
}
