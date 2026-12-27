import { catalogAbilities } from '@/features/catalog-masters/shared/lib/permissions';
import { MediaView } from '@/features/media/components/media-view';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Media library' };

// M04.9 Media library (CAT-W2.3).
export default async function Page() {
  const user = await requireAccess('M04.9');
  return <MediaView abilities={catalogAbilities(user, 'media')} />;
}
