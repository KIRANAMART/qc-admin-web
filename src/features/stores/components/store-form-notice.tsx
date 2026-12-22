'use client';

import Link from 'next/link';
import type { MouseEvent } from 'react';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { storeHref } from '../lib/paths';
import type { StoreListItem } from '../types';

export type StoreNotice =
  | { kind: 'taken'; text: string; other: StoreListItem | null }
  | { kind: 'conflict' }
  | { kind: 'problem'; text: string; requestId?: string };

/** The message box above the form after a save that didn't work. */
export function StoreFormNotice({
  notice,
  onOpenOther,
  onReload
}: {
  notice: StoreNotice;
  onOpenOther: (e: MouseEvent) => void;
  onReload: () => void;
}) {
  switch (notice.kind) {
    case 'taken':
      return (
        <AuthBanner tone='error'>
          <p>
            {notice.text}{' '}
            {notice.other && (
              <Link
                href={storeHref(notice.other.id)}
                onClick={onOpenOther}
                className='font-medium underline underline-offset-4'
              >
                Open {notice.other.code}
              </Link>
            )}
          </p>
        </AuthBanner>
      );
    case 'conflict':
      return (
        <AuthBanner tone='error'>
          <p>
            This store was updated by someone else.{' '}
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
