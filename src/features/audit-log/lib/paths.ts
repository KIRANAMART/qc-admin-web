import { editBrandHref } from '@/features/catalog-masters/brands/lib/paths';
import { editCategoryHref } from '@/features/catalog-masters/categories/lib/paths';
import { taxClassHref } from '@/features/catalog-masters/tax-classes/lib/url-state';
import { editCityHref } from '@/features/cities/lib/paths';
import { imageHref } from '@/features/media/lib/url-state';
import { productHref } from '@/features/products/lib/paths';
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
    case 'category':
      // The order of the main categories has no record of its own.
      return subjectId === 'main' ? null : editCategoryHref(subjectId);
    case 'brand':
      return editBrandHref(subjectId);
    case 'tax_class':
      return taxClassHref(subjectId);
    case 'product':
      return productHref(subjectId);
    case 'image':
      return imageHref(subjectId);
    default:
      return null;
  }
}
