'use client';

import { cn } from '@/lib/utils';
import { useVendorPage } from '../lib/vendor-page-context';
import { ApplicationCard } from './application-card';
import { BankCard } from './bank-card';
import { BusinessCard } from './business-card';
import { ContactCard } from './contact-card';
import { DeliveryCard } from './delivery-card';
import { HistoryCard } from './history-card';
import { OwnerCard } from './owner-card';
import { ReadyCard } from './ready-card';

// Two columns on wide screens; below that the columns dissolve into one list of cards.
const COLUMN = 'contents lg:flex lg:min-w-0 lg:flex-col lg:gap-4';

/** What we know about the vendor. */
export function ProfileTab() {
  const page = useVendorPage();
  if (!page) return null;
  const { vendor, abilities } = page;
  const ready = vendor.setup.owner_signed_in && vendor.setup.location_ready;
  return (
    <div className='grid items-start gap-4 lg:grid-cols-2'>
      <div className={COLUMN}>
        <BusinessCard vendor={vendor} />
        <OwnerCard vendor={vendor} />
        <ContactCard vendor={vendor} />
        <DeliveryCard vendor={vendor} />
      </div>
      <div className={COLUMN}>
        {/* A new vendor: what is missing comes first, also on phones. */}
        <div className={cn(!ready && 'max-lg:order-first')}>
          <ReadyCard vendor={vendor} />
        </div>
        <BankCard vendor={vendor} />
        <ApplicationCard vendor={vendor} canOpen={abilities.canViewApplications} />
        <HistoryCard vendor={vendor} canViewAll={abilities.canViewHistory} />
      </div>
    </div>
  );
}
