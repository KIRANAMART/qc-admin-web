'use client';

import { AuthBanner } from '@/features/auth/components/auth-banner';

export type VendorNotice =
  | { kind: 'conflict' }
  | { kind: 'problem'; text: string; requestId?: string };

/** The message box above the form after a save that didn't work. */
export function VendorFormNotice({
  notice,
  onReload
}: {
  notice: VendorNotice;
  onReload: () => void;
}) {
  if (notice.kind === 'problem') {
    return (
      <AuthBanner tone='error' requestId={notice.requestId}>
        {notice.text}
      </AuthBanner>
    );
  }
  return (
    <AuthBanner tone='warning'>
      <p>
        <strong>Someone else updated this vendor.</strong> Your changes are not saved.{' '}
        <button type='button' className='font-medium underline' onClick={onReload}>
          Reload
        </button>
      </p>
    </AuthBanner>
  );
}
