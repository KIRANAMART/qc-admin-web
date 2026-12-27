import { CategoriesView } from '@/features/catalog-masters/categories/components/categories-view';
import { catalogAbilities } from '@/features/catalog-masters/shared/lib/permissions';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Categories' };

// M04.2 Categories (CAT-W1.1).
export default async function Page() {
  const user = await requireAccess('M04.2');
  return <CategoriesView abilities={catalogAbilities(user, 'categories')} />;
}
