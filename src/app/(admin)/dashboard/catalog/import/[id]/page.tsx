import { ImportPage } from '@/features/catalog-import/components/import-page';
import { importAbilities } from '@/features/catalog-import/lib/permissions';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Import' };

// CAT-W3.5 to W3.7 one import, by number or id: check, confirm, progress, result.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAccess('M04.8');
  const { id } = await params;
  return <ImportPage key={id} id={id} abilities={importAbilities(user)} />;
}
