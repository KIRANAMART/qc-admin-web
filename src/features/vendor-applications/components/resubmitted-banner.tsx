import { AuthBanner } from '@/features/auth/components/auth-banner';
import { isNewFile, joinNames } from '../lib/application';
import { DOCUMENT_LABELS } from '../lib/labels';
import type { VendorApplication } from '../types';

/** After the vendor sent it again: what is new and what must be checked. */
export function ResubmittedBanner({ application }: { application: VendorApplication }) {
  const files = application.documents
    .filter((document) => isNewFile(application, document))
    .map((document) => DOCUMENT_LABELS[document.type]);
  const toCheck = application.documents
    .filter((document) => document.mark === 'to_check')
    .map((document) => DOCUMENT_LABELS[document.type]);
  return (
    <AuthBanner tone='info'>
      <strong>
        {files.length > 0
          ? `The vendor sent ${files.length} new ${files.length === 1 ? 'file' : 'files'}.`
          : 'The vendor sent the application again.'}
      </strong>{' '}
      {toCheck.length > 0
        ? `${joinNames(toCheck)} ${toCheck.length === 1 ? 'needs' : 'need'} checking again. Files marked OK stay OK.`
        : 'Every file has been checked.'}
    </AuthBanner>
  );
}
