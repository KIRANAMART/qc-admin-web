import Link from 'next/link';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { formatDateTime } from '@/features/staff-users/lib/format';
import { isResubmitted, rejectText, requestedText } from '../lib/application';
import { vendorHref } from '@/features/vendors/lib/paths';
import type { VendorApplication } from '../types';
import { ResubmittedBanner } from './resubmitted-banner';

/** What happened last, above the page. Nothing for an application that was sent once. */
export function ReviewBanner({ application }: { application: VendorApplication }) {
  const last = application.history[0];
  if (isResubmitted(application)) return <ResubmittedBanner application={application} />;
  if (!last || last.status !== application.status) return null;
  const by = last.by_name ? ` by ${last.by_name}` : '';
  const when = formatDateTime(last.happened_at);

  if (last.status === 'changes_requested') {
    const count = last.requested_changes.length;
    return (
      <AuthBanner tone='warning'>
        <strong>Waiting for the vendor since {when}.</strong> Asked for {count}{' '}
        {count === 1 ? 'change' : 'changes'}: {requestedText(last)}.
      </AuthBanner>
    );
  }
  if (last.status === 'approved') {
    return (
      <AuthBanner tone='success'>
        <strong>
          Approved{by}, {when}.
        </strong>{' '}
        The owner has been invited to set a password.
        {application.vendor && (
          <>
            {' '}
            <Link
              href={vendorHref(application.vendor.id)}
              className='text-primary font-medium hover:underline'
            >
              Open vendor {application.vendor.number}
            </Link>
          </>
        )}
      </AuthBanner>
    );
  }
  if (last.status === 'rejected') {
    return (
      <AuthBanner tone='error'>
        <strong>
          Rejected{by}, {when}.
        </strong>{' '}
        {rejectText(last)}.{last.note && ` "${last.note}"`}
      </AuthBanner>
    );
  }
  return null;
}
