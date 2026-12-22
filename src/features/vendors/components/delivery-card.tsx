import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { InfoList } from '@/features/vendor-applications/components/info-list';
import { DELIVERY_LABELS, DELIVERY_MEANS } from '@/features/vendor-applications/lib/labels';
import type { Vendor } from '../types';

export function DeliveryCard({ vendor: { business } }: { vendor: Vendor }) {
  return (
    <InfoCard title='Delivery'>
      <InfoList
        rows={[
          ['Mode', DELIVERY_LABELS[business.delivery_mode]],
          ['Means', DELIVERY_MEANS[business.delivery_mode]]
        ]}
      />
    </InfoCard>
  );
}
