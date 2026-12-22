import { DELIVERY_LABELS, DELIVERY_MEANS } from '../lib/labels';
import type { VendorApplication } from '../types';
import { InfoList } from './info-list';
import { InfoCard } from './info-card';

export function DeliveryCard({ application: { business } }: { application: VendorApplication }) {
  const mode = business.delivery_mode;
  return (
    <InfoCard title='Delivery'>
      <InfoList
        rows={[
          ['Mode', mode && DELIVERY_LABELS[mode]],
          ['Means', mode && DELIVERY_MEANS[mode]]
        ]}
      />
    </InfoCard>
  );
}
