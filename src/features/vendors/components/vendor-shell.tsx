'use client';

import { useSelectedLayoutSegment } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import PageContainer from '@/components/layout/page-container';
import { isNotFound } from '@/features/stores/components/store-not-found';
import { DELIVERY_LABELS } from '@/features/vendor-applications/lib/labels';
import { useVendor } from '../api/use-vendor';
import { fromVendor } from '../lib/switchable';
import { VendorPageContext } from '../lib/vendor-page-context';
import type { VendorAbilities, VendorSwitch } from '../types';
import { SuspendedBanner } from './suspended-banner';
import { VendorActions } from './vendor-actions';
import { VendorLoadError } from './vendor-load-error';
import { VendorNotFound } from './vendor-not-found';
import { VendorSkeleton } from './vendor-skeleton';
import { VendorStatusBadge } from './vendor-status-badge';
import { VendorSwitchDialog } from './vendor-switch-dialog';
import { VendorTabs } from './vendor-tabs';

/** VND-W2.2 vendor page: name, actions, suspended banner and tabs around the open tab. */
export function VendorShell({
  id,
  abilities,
  children
}: {
  id: string;
  abilities: VendorAbilities;
  children: ReactNode;
}) {
  const current = useSelectedLayoutSegment() ?? 'profile';
  const query = useVendor(id);
  const vendor = query.data;
  const [action, setAction] = useState<VendorSwitch>('suspend');
  const [dialogOpen, setDialogOpen] = useState(false);

  if (query.isError && isNotFound(query.error)) return <VendorNotFound />;
  if (!vendor) {
    return (
      <PageContainer pageTitle='Vendor'>
        {query.isError ? (
          <VendorLoadError error={query.error} onRetry={() => void query.refetch()} />
        ) : (
          <VendorSkeleton />
        )}
        {/* Draws nothing yet, but a tab that is not allowed answers 403 right away. */}
        {children}
      </PageContainer>
    );
  }

  const { business } = vendor;
  return (
    <PageContainer
      pageTitle={business.shop_name}
      pageDescription={[vendor.number, business.city.name, DELIVERY_LABELS[business.delivery_mode]]
        .filter(Boolean)
        .join(' · ')}
      pageHeaderAction={
        <VendorActions
          vendor={vendor}
          abilities={abilities}
          onSwitch={(next) => {
            setAction(next);
            setDialogOpen(true);
          }}
        />
      }
    >
      <div className='flex flex-col gap-4'>
        <div>
          <VendorStatusBadge status={vendor.status} />
        </div>
        {vendor.status === 'suspended' && <SuspendedBanner vendor={vendor} />}
        <VendorTabs vendorId={id} abilities={abilities} current={current} />
        <VendorPageContext value={{ vendor, abilities }}>{children}</VendorPageContext>
      </div>
      {abilities.canSwitch && (
        <VendorSwitchDialog
          vendor={fromVendor(vendor)}
          action={action}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
        />
      )}
    </PageContainer>
  );
}
