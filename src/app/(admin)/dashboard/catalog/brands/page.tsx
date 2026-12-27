import { BrandsView } from '@/features/catalog-masters/brands/components/brands-view';
import { catalogAbilities } from '@/features/catalog-masters/shared/lib/permissions';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Brands' };

// M04.3 Brands (CAT-W1.2).
export default async function Page() {
  const user = await requireAccess('M04.3');
  return <BrandsView abilities={catalogAbilities(user, 'brands')} />;
}
