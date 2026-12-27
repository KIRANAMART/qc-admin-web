'use client';

import { useRef } from 'react';
import { Button } from '@kiranamart/ui-web';
import { useFileDrop } from '@/features/media/hooks/use-file-drop';
import { cn } from '@/lib/utils';

/** Takes one CSV, chosen or dropped anywhere on the page. */
export function FileDropZone({ onFile }: { onFile: (file: File) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const over = useFileDrop({ onDrop: ([file]) => file && onFile(file) });
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-3 rounded-lg border-2 border-dashed p-8 text-center',
        over !== null && 'border-primary bg-muted'
      )}
    >
      <strong className='max-md:hidden'>
        {over === null ? 'Drop a CSV file here' : 'Drop to use this file'}
      </strong>
      <Button type='button' variant='outline' onClick={() => input.current?.click()}>
        Choose a file
      </Button>
      <input
        ref={input}
        type='file'
        accept='.csv,text/csv'
        aria-label='Choose a CSV file'
        className='sr-only'
        tabIndex={-1}
        onChange={(e) => {
          const [file] = Array.from(e.target.files ?? []);
          // The same file can be chosen again after it was corrected.
          e.target.value = '';
          if (file) onFile(file);
        }}
      />
      <span className='text-muted-foreground text-sm'>CSV (UTF-8), up to 5,000 rows and 10 MB</span>
    </div>
  );
}
