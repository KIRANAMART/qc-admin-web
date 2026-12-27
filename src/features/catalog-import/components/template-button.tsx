'use client';

import type { ComponentProps } from 'react';
import { Button } from '@kiranamart/ui-web';
import { useDownload } from '../api/use-download';

/** The empty CSV with every column of today and a few example lines. */
export function TemplateButton(
  props: Pick<ComponentProps<typeof Button>, 'variant' | 'className'>
) {
  const download = useDownload();
  return (
    <Button
      type='button'
      {...props}
      loading={download.isPending}
      onClick={() => download.mutate({ kind: 'template' })}
    >
      Download template
    </Button>
  );
}
