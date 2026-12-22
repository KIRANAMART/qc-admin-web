import PageContainer from '@/components/layout/page-container';
import { BackToApplications } from './back-to-applications';

/** Same text for "doesn't exist" and "outside your cities", so nothing leaks. */
export function ApplicationNotFound() {
  return (
    <PageContainer
      pageTitle='Application not found'
      pageDescription='This link may be wrong, or the application is outside your access.'
    >
      <div>
        <BackToApplications />
      </div>
    </PageContainer>
  );
}
