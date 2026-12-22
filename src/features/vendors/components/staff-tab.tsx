'use client';

import { LoadError } from '@/features/staff-users/components/load-error';
import { useVendorStaff } from '../api/use-vendor-staff';
import { needsNewInvite } from '../lib/format';
import { useVendorPage, type VendorPageData } from '../lib/vendor-page-context';
import { OwnerInviteBanner } from './owner-invite-banner';
import { StaffCards } from './staff-cards';
import { StaffTable } from './staff-table';
import { TabSkeleton } from './tab-skeleton';

/** Read only: the owner manages staff in the vendor portal. Mobiles are masked. */
export function StaffTab() {
  const page = useVendorPage();
  return page && <Staff {...page} />;
}

function Staff({ vendor, abilities }: VendorPageData) {
  const { data: people, isError, error, refetch } = useVendorStaff(vendor.id);
  if (!people) {
    return isError ? (
      <LoadError what='staff' error={error} onRetry={() => void refetch()} />
    ) : (
      <TabSkeleton label='Loading staff' />
    );
  }
  const active = people.filter((person) => person.status === 'active').length;
  return (
    <div className='flex flex-col gap-3'>
      {needsNewInvite(vendor) && <OwnerInviteBanner vendor={vendor} canSend={abilities.canEdit} />}
      <p className='text-muted-foreground text-sm'>
        {people.length} {people.length === 1 ? 'person' : 'people'}, {active} active. The owner adds
        and removes staff in the vendor portal.
      </p>
      <div className='hidden md:block'>
        <StaffTable people={people} />
      </div>
      <div className='md:hidden'>
        <StaffCards people={people} />
      </div>
    </div>
  );
}
