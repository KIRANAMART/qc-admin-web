export const APPLICATIONS_PATH = '/dashboard/partners/vendors/onboarding';

export const applicationHref = (id: string) => `${APPLICATIONS_PATH}/${encodeURIComponent(id)}`;
/** The vendors list, searched by number. KAN-319 can point it at the vendor's own page. */
export const vendorHref = (vendor: { number: string }) =>
  `/dashboard/partners/vendors?q=${encodeURIComponent(vendor.number)}`;
/** Our own route: the file itself, never a link to the storage. */
export const documentFileUrl = (applicationId: string, documentId: string) =>
  `/api/vendor-applications/${encodeURIComponent(applicationId)}/documents/${encodeURIComponent(documentId)}/file`;
