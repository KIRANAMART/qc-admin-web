'use client';

import Link from 'next/link';
import { useEffect, useRef, type MouseEvent } from 'react';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import type { FormNotice } from '../hooks/use-save-problems';

interface Props {
  notice: FormNotice;
  /** category, brand, attribute, tax class */
  what: string;
  onReload: () => void;
  /** Can stop the link, to keep unsaved changes. */
  onOpenOther: (e: MouseEvent) => void;
}

/** The banner above a catalog form after a refused save. Save is at the bottom, so it scrolls here. */
export function FormNoticeBanner(props: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const { notice } = props;
  useEffect(() => {
    // A wrong field gets the focus itself. (jsdom can't scroll.)
    if (notice.kind !== 'taken') ref.current?.scrollIntoView?.({ block: 'center' });
  }, [notice]);
  return (
    <div ref={ref}>
      <Message {...props} />
    </div>
  );
}

function Message({ notice, what, onReload, onOpenOther }: Props) {
  switch (notice.kind) {
    case 'taken':
      return (
        <AuthBanner tone='error'>
          <p>
            {notice.text}{' '}
            {notice.other && (
              <Link
                href={notice.other.href}
                onClick={onOpenOther}
                className='font-medium underline underline-offset-4'
              >
                {notice.other.label ?? `Open ${notice.other.name}`}
              </Link>
            )}
          </p>
        </AuthBanner>
      );
    case 'conflict':
      return (
        <AuthBanner tone='warning'>
          <p>
            <strong>
              {notice.by ?? 'Someone else'} updated this {what} in the meantime.
            </strong>{' '}
            Your changes are not saved.{' '}
            <button type='button' className='font-medium underline' onClick={onReload}>
              Reload
            </button>
          </p>
        </AuthBanner>
      );
    case 'problem':
      return (
        <AuthBanner tone='error' requestId={notice.requestId}>
          {notice.text}
        </AuthBanner>
      );
  }
}
