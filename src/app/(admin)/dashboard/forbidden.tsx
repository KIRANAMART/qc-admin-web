import { headers } from 'next/headers';
import PageContainer from '@/components/layout/page-container';
import { ForbiddenState } from '@/components/status-states';
import { getCurrentUser } from '@/lib/auth/session';
import { neededPermission } from '@/lib/rbac/guard';

// forbidden() anywhere under /dashboard renders here (HTTP 403), inside the sidebar and header.
// IAM-W3.3: shows the missing permission, the user's roles + scope and the request id.
export default async function DashboardForbidden() {
  const [user, requestHeaders] = await Promise.all([getCurrentUser(), headers()]);
  return (
    <PageContainer>
      <ForbiddenState
        className='py-16'
        details={{
          needs: neededPermission(),
          roles: user?.roleLabel ?? user?.role,
          scope: user?.scopeLabel,
          requestId: requestHeaders.get('x-request-id') ?? undefined
        }}
      />
    </PageContainer>
  );
}
