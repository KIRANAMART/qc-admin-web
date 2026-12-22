import { formatPhone } from '../lib/format';
import type { VendorApplication } from '../types';
import { HintLine } from './hint-line';
import { InfoList } from './info-list';
import { InfoCard } from './info-card';

export function OwnerCard({ application: { owner } }: { application: VendorApplication }) {
  return (
    <InfoCard title='Owner'>
      <InfoList
        rows={[
          ['Name', owner.name],
          [
            'Mobile',
            // The owner entered a code before the application could be sent.
            <span key='mobile' className='flex flex-wrap gap-x-2'>
              {formatPhone(owner.phone)}
              <HintLine hint={{ tone: 'ok', text: 'Verified' }} />
            </span>
          ],
          ['Email', owner.email]
        ]}
      />
    </InfoCard>
  );
}
