import Link from 'next/link';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { InfoList } from '@/features/vendor-applications/components/info-list';
import { vendorHref } from '@/features/vendors/lib/paths';
import type { ProductRequest } from '../types';

export function VendorCard({
  request: { vendor, sent_by: sentBy, vendor_note: note },
  linkVendor
}: {
  request: ProductRequest;
  linkVendor: boolean;
}) {
  return (
    <InfoCard title='Vendor'>
      <InfoList
        rows={[
          [
            'Shop',
            <span key='shop'>
              {linkVendor ? (
                <Link href={vendorHref(vendor.id)} className='text-primary hover:underline'>
                  {vendor.name}
                </Link>
              ) : (
                vendor.name
              )}
              {vendor.city && `, ${vendor.city}`}
            </span>
          ],
          ['Sent by', sentBy],
          ['Requests', `${vendor.requests} sent, ${vendor.approved} approved`],
          ['Note', note ? `"${note}"` : 'None']
        ]}
      />
    </InfoCard>
  );
}
