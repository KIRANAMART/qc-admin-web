import NotificationsPage from '@/features/notifications/components/notifications-page';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = {
  title: 'My Notifications'
};

export default async function Page() {
  await requireAccess('M16.3');
  return <NotificationsPage />;
}
