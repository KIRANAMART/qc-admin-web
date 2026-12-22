import { ApplicationReview } from '@/features/vendor-applications/components/application-review';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Vendor application' };

// VND-W1.2 review page; an application outside the scope answers 404.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAccess('M09.1');
  const { id } = await params;
  return <ApplicationReview id={id} />;
}
