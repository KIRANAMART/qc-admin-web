import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { InfoList } from '@/features/vendor-applications/components/info-list';
import { formatPhone } from '@/features/vendor-applications/lib/format';
import { licenceText } from '../lib/format';
import type { Vendor } from '../types';

/** Checked with documents, so not part of the form. */
export function LockedDetailsCard({ vendor }: { vendor: Vendor }) {
  const { business, bank_account: bank, owner } = vendor;
  return (
    <InfoCard title="Can't be changed here">
      <div className='flex flex-col gap-3'>
        <InfoList
          rows={[
            ['Legal name', business.legal_name],
            ['GSTIN', business.gstin],
            ['PAN', business.pan],
            ['FSSAI', licenceText(business.fssai_number, business.fssai_valid_until)],
            ['Bank', bank.account_number],
            ['City', business.city.name],
            ['Owner', owner && `${owner.name}, ${formatPhone(owner.phone)}`]
          ]}
        />
        <p className='text-muted-foreground text-sm'>
          These were checked with documents. A change needs a new check.
        </p>
      </div>
    </InfoCard>
  );
}
