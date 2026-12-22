import { ApplicationsView } from '@/features/vendor-applications/components/applications-view';
import { applicationAbilities } from '@/features/vendor-applications/lib/permissions';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Vendor applications' };

// M09.1 Vendor onboarding and KYC (VND-W1.1).
export default async function Page() {
  const user = await requireAccess('M09.1');
  return <ApplicationsView abilities={applicationAbilities(user)} />;
}
