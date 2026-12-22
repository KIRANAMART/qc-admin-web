import PageContainer from '@/components/layout/page-container';
import { BackToVendors } from './back-to-vendors';

/** Same text for "doesn't exist" and "outside your cities", so nothing leaks. */
export function VendorNotFound() {
  return (
    <PageContainer
      pageTitle='Vendor not found'
      pageDescription='This link may be wrong, or the vendor is outside your access.'
    >
      <div>
        <BackToVendors />
      </div>
    </PageContainer>
  );
}
