import { editCityHref } from '@/features/cities/lib/paths';
import { ROLES_PATH } from '@/features/roles/lib/paths';
import { storeHref } from '@/features/stores/lib/paths';
import { applicationHref } from '@/features/vendor-applications/lib/paths';
import { vendorHref } from '@/features/vendors/lib/paths';
import { AUDIT_PATH, USERS_PATH } from '@/features/staff-users/lib/paths';

export { AUDIT_PATH };

/** Where "Open record" goes for a subject type, if the admin portal has a page for it. */
export function recordHref(subjectType: string, subjectId: string): string | null {
  const id = encodeURIComponent(subjectId);
  switch (subjectType) {
    case 'staff_user':
      return `${USERS_PATH}/${id}`;
    case 'role':
      return `${ROLES_PATH}/${id}`;
    case 'city':
      return editCityHref(subjectId);
    case 'store':
      return storeHref(subjectId);
    case 'vendor_application':
      return applicationHref(subjectId);
    case 'vendor':
      return vendorHref(subjectId);
    default:
      return null;
  }
}
