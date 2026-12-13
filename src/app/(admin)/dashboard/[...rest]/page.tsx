import { notFound } from 'next/navigation';
import { ModulePlaceholder } from '@/components/module-placeholder';
import { findEntry } from '@/lib/rbac/access';
import { requireEntryAccess } from '@/lib/rbac/guard';

// Every /dashboard URL without its own page lands here (KAN-57). The module registry
// decides: unknown URL -> 404, hidden release -> 404, no permission -> 403,
// otherwise a "coming soon" page. A real screen added later as its own folder
// (e.g. dashboard/orders/page.tsx) takes priority over this route automatically.
export default async function ModuleRoute({ params }: { params: Promise<{ rest: string[] }> }) {
  const { rest } = await params;
  const match = findEntry(`/dashboard/${rest.join('/')}`);
  if (!match) notFound();
  await requireEntryAccess(match.entry);
  return <ModulePlaceholder moduleTitle={match.moduleTitle} entry={match.entry} />;
}
