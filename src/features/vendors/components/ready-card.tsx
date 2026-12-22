import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { formatDate } from '@/features/vendor-applications/lib/dates';
import { loginState } from '../lib/format';
import type { Vendor } from '../types';
import { ReadyStep } from './ready-step';

/** What a vendor must do before customers can order. They do it in the vendor portal, not we. */
export function ReadyCard({ vendor }: { vendor: Vendor }) {
  const { owner_signed_in: signedIn, location_ready: locationReady } = vendor.setup;
  const inOurStore = vendor.business.delivery_mode === 'dark_store_stock';
  return (
    <InfoCard title='Ready to sell'>
      <ul className='flex flex-col gap-3'>
        <ReadyStep done={signedIn} title='Owner signed in' text={ownerText(vendor)} />
        <ReadyStep
          done={locationReady}
          title={inOurStore ? 'Location added' : 'Location with hours and area'}
          text={locationText(vendor, locationReady)}
        />
      </ul>
    </InfoCard>
  );
}

function ownerText({ owner, setup }: Vendor): string {
  if (setup.owner_signed_in) return 'Can use the vendor portal';
  if (!owner) return 'No owner login yet';
  if (loginState(owner) === 'expired') return 'The invite has expired, send a new one on Staff';
  return owner.invited_at
    ? `Invited ${formatDate(owner.invited_at)}, the link works 48 hours`
    : 'Not signed in yet';
}

function locationText({ locations }: Vendor, ready: boolean): string {
  if (locations.total === 0) return 'None yet';
  if (!ready) return 'Hours, radius or delivery time are missing';
  return `${locations.total} ${locations.total === 1 ? 'location' : 'locations'}`;
}
