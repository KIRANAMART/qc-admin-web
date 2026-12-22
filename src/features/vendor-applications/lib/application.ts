import type {
  ChangeItem,
  DocumentType,
  VendorApplication,
  VendorApplicationDocument,
  VendorApplicationEvent,
  VendorApplicationListItem
} from '../types';
import {
  CHANGE_ITEM_LABELS,
  CHANGE_REASON_LABELS,
  DOCUMENT_LABELS,
  REJECT_REASON_LABELS
} from './labels';

/** Sent again after a change request. For the API it is still "submitted". */
export const isResubmitted = (
  application: Pick<VendorApplicationListItem, 'status' | 'submit_count'>
) => application.status === 'submitted' && application.submit_count > 1;

export const applicationName = (application: VendorApplication) =>
  application.business.shop_name ?? application.number;

export const documentOf = (application: VendorApplication, type: DocumentType) =>
  application.documents.find((document) => document.type === type);

const lastRequest = (application: VendorApplication) =>
  application.history.find((event) => event.status === 'changes_requested');

/** The vendor sent this file after the last change request, and nobody has checked it yet. */
export function isNewFile(
  application: VendorApplication,
  document: VendorApplicationDocument
): boolean {
  const asked = lastRequest(application);
  return (
    isResubmitted(application) &&
    document.mark === 'to_check' &&
    asked !== undefined &&
    Date.parse(document.uploaded_at) > Date.parse(asked.happened_at)
  );
}

/** The first file that still needs a look, else the first one. */
export const firstToCheck = (application: VendorApplication) =>
  application.documents.find((document) => document.mark === 'to_check') ??
  application.documents[0];

/** What still stops Approve, or null. The backend checks it again. */
export function approveBlocker(application: VendorApplication): string | null {
  if (application.can_approve) return null;
  const left = application.required_documents.length - application.documents_ok;
  if (left > 0) return `${left} ${left === 1 ? 'file' : 'files'} left before you can approve`;
  if (!application.checks.tax_ids_unused) return 'Another vendor already uses this GSTIN or PAN';
  return 'This application can not be approved now';
}

/** Files that must be in a change request, because staff marked them Needs change. */
export const itemsToChange = (application: VendorApplication): DocumentType[] =>
  application.documents
    .filter((document) => document.mark === 'needs_change')
    .map((document) => document.type);

/** What staff may ask to change here: only the files this business must send, and the typed details. */
export const possibleChangeItems = (application: VendorApplication): ChangeItem[] =>
  (Object.keys(CHANGE_ITEM_LABELS) as ChangeItem[]).filter(
    (item) =>
      !(item in DOCUMENT_LABELS) || application.required_documents.includes(item as DocumentType)
  );

/** "GST certificate, Bank proof and PAN card" */
export function joinNames(names: string[]): string {
  if (names.length < 2) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** "FSSAI licence (details do not match), Bank proof (unreadable)" */
export const requestedText = (event: VendorApplicationEvent) =>
  event.requested_changes
    .map(
      ({ item, reason }) =>
        `${CHANGE_ITEM_LABELS[item]} (${CHANGE_REASON_LABELS[reason].toLowerCase()})`
    )
    .join(', ');

/** Heading of a line in the History card. */
export function eventTitle(event: VendorApplicationEvent): string {
  switch (event.status) {
    case 'submitted':
      return event.submit_count > 1 ? 'Resubmitted' : 'Submitted';
    case 'changes_requested':
      return 'Changes requested';
    case 'approved':
      return 'Approved';
    case 'rejected':
      return 'Rejected';
    default:
      return 'Started';
  }
}

export const rejectText = (event: VendorApplicationEvent) =>
  event.reject_reason ? REJECT_REASON_LABELS[event.reject_reason] : '';
