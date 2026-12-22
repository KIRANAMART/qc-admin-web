import { CitiesView } from '@/features/cities/components/cities-view';
import { cityAbilities } from '@/features/cities/lib/permissions';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Cities' };

// M06.1 Cities list (STR-W1.1).
export default async function Page() {
  const user = await requireAccess('M06.1');
  return <CitiesView abilities={cityAbilities(user)} />;
}
