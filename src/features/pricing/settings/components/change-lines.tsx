import type { ChangeLine } from '../lib/text';

/** "Free delivery from: ₹199 → ₹249", one line for each value. */
export function ChangeLines({ lines }: { lines: ChangeLine[] }) {
  return (
    <ul className='flex list-disc flex-col gap-1 pl-5'>
      {lines.map(({ label, before, after }) => (
        <li key={label}>
          {label}:{' '}
          {before === after ? (
            `${after}, no change`
          ) : (
            <>
              {before} <span aria-hidden='true'>→</span>
              <span className='sr-only'>to</span> <strong>{after}</strong>
            </>
          )}
        </li>
      ))}
    </ul>
  );
}
