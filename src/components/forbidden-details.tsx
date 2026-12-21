'use client';

import { useState } from 'react';
import { Button } from '@kiranamart/ui-web';

export interface ForbiddenInfo {
  /** Permission code the page needs, e.g. access.roles.create */
  needs?: string;
  /** "City head, Support" */
  roles?: string;
  /** "All cities", "1 city" */
  scope?: string;
  requestId?: string;
}

/** IAM-W3.3 403 details: what was needed, who you are, request id, and a copy button. */
export function ForbiddenDetails({ info }: { info: ForbiddenInfo }) {
  const [copied, setCopied] = useState(false);
  const lines = [
    info.needs && `Needs: ${info.needs}`,
    info.roles && `Your roles: ${info.roles}${info.scope ? ` (${info.scope})` : ''}`,
    info.requestId && `Request id: ${info.requestId}`
  ].filter((line): line is string => Boolean(line));
  if (lines.length === 0) return null;

  const copy = async () => {
    const page = typeof window === 'undefined' ? '' : `Page: ${window.location.pathname}\n`;
    try {
      await navigator.clipboard.writeText(`${page}${lines.join('\n')}`);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className='flex flex-col items-center gap-3'>
      <pre
        data-testid='forbidden-details'
        className='bg-muted rounded-md border px-4 py-2 text-left font-mono text-xs whitespace-pre-wrap'
      >
        {lines.join('\n')}
      </pre>
      <Button variant='outline' size='sm' onClick={() => void copy()}>
        {copied ? 'Copied' : 'Copy details for your admin'}
      </Button>
    </div>
  );
}
