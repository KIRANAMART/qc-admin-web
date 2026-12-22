export const APPLICATIONS_PATH = '/dashboard/partners/vendors/onboarding';

export const applicationHref = (id: string) => `${APPLICATIONS_PATH}/${encodeURIComponent(id)}`;
/** Our own route: the file itself, never a link to the storage. */
export const documentFileUrl = (applicationId: string, documentId: string) =>
  `/api/vendor-applications/${encodeURIComponent(applicationId)}/documents/${encodeURIComponent(documentId)}/file`;
