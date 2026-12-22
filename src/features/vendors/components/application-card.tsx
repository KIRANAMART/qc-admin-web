import Link from 'next/link';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { InfoList } from '@/features/vendor-applications/components/info-list';
import { formatDate } from '@/features/vendor-applications/lib/dates';
import { applicationHref } from '@/features/vendor-applications/lib/paths';
import type { Vendor } from '../types';

/** Where the vendor came from, with its documents. */
export function ApplicationCard({ vendor, canOpen }: { vendor: Vendor; canOpen: boolean }) {
  const { application, approved_at, approved_by_name } = vendor;
  return (
    <InfoCard title='Application'>
      <InfoList
        rows={[
          [
            'Approved',
            [formatDate(approved_at), approved_by_name && `by ${approved_by_name}`]
              .filter(Boolean)
              .join(', ')
          ],
          [
            'Application',
            canOpen ? (
              <Link
                key='application'
                href={applicationHref(application.id)}
                className='text-primary font-medium hover:underline'
              >
                {application.number}
              </Link>
            ) : (
              application.number
            )
          ]
        ]}
      />
    </InfoCard>
  );
}
