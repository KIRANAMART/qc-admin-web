import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { InfoList } from '@/features/vendor-applications/components/info-list';
import { formatPhone } from '@/features/vendor-applications/lib/format';
import type { Vendor } from '../types';

/** For our staff and riders. Customers never see it. */
export function ContactCard({ vendor: { contact } }: { vendor: Vendor }) {
  return (
    <InfoCard title='Shop contact'>
      <InfoList
        rows={[
          ['Phone', formatPhone(contact.phone)],
          ['Email', contact.email]
        ]}
      />
    </InfoCard>
  );
}
