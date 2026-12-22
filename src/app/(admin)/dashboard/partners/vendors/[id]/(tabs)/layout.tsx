import type { ReactNode } from 'react';
import { MapAdapterProvider } from '@/features/maps/components/map-adapter-provider';
import { mapConfig } from '@/features/maps/lib/provider';
import { VendorShell } from '@/features/vendors/components/vendor-shell';
import { vendorAbilities } from '@/features/vendors/lib/permissions';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Vendor' };

// VND-W2.2 vendor page. The layout loads the vendor once for all tabs; one outside the scope
// answers 404.
export default async function Layout({
  params,
  children
}: {
  params: Promise<{ id: string }>;
  children: ReactNode;
}) {
  const user = await requireAccess('M09.2');
  const { id } = await params;
  return (
    <MapAdapterProvider config={mapConfig()}>
      <VendorShell key={id} id={id} abilities={vendorAbilities(user)}>
        {children}
      </VendorShell>
    </MapAdapterProvider>
  );
}
