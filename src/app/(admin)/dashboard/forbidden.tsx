import PageContainer from '@/components/layout/page-container';
import { ForbiddenState } from '@/components/status-states';

// forbidden() anywhere under /dashboard renders here (HTTP 403), inside the sidebar and header.
export default function DashboardForbidden() {
  return (
    <PageContainer>
      <ForbiddenState className='py-16' />
    </PageContainer>
  );
}
