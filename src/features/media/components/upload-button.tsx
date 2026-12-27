'use client';

import { useRef, type ComponentProps } from 'react';
import { Button } from '@kiranamart/ui-web';
import { IMAGE_TYPES } from '@/features/catalog-masters/shared/lib/image-file';

/** Opens the file chooser; on a phone the system offers the camera and the photos. */
export function UploadButton({
  onFiles,
  multiple = true,
  inputLabel = 'Choose images',
  children,
  ...props
}: Omit<ComponentProps<typeof Button>, 'onClick' | 'type'> & {
  onFiles: (files: File[]) => void;
  multiple?: boolean;
  inputLabel?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button type='button' {...props} onClick={() => input.current?.click()}>
        {children}
      </Button>
      <input
        ref={input}
        type='file'
        multiple={multiple}
        accept={IMAGE_TYPES.join(',')}
        aria-label={inputLabel}
        className='sr-only'
        tabIndex={-1}
        disabled={props.disabled}
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          // The same file can be chosen again after a problem.
          e.target.value = '';
          if (files.length > 0) onFiles(files);
        }}
      />
    </>
  );
}
