import type { ReactNode } from 'react';

/** One record on a phone: title with a badge and the ⋯ menu, then two quiet lines. */
export function MasterCard({
  title,
  aside,
  menu,
  lines
}: {
  title: ReactNode;
  aside?: ReactNode;
  menu: ReactNode;
  lines: string[];
}) {
  return (
    <li className='flex items-start gap-2 rounded-lg border p-3'>
      <div className='flex min-w-0 flex-1 flex-col gap-1'>
        <div className='flex min-h-9 items-center justify-between gap-2'>
          <span className='min-w-0 text-sm font-semibold break-words'>{title}</span>
          {aside}
        </div>
        {lines.map((line) => (
          <span key={line} className='text-muted-foreground text-xs break-words'>
            {line}
          </span>
        ))}
      </div>
      {menu}
    </li>
  );
}
