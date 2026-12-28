import { formatPaise } from '@/features/products/lib/money';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { FactList } from '../../shared/components/fact-list';
import type { Supplier } from '../../types';
import { licenceText, phoneText, sellsText, termsText } from '../lib/supplier-text';

export function SupplierDetails({ supplier }: { supplier: Supplier }) {
  const { fssai, drug_licence: drug, min_order_paise: smallest } = supplier;
  const place = [supplier.city_name, supplier.pincode].filter(Boolean).join(' ');
  return (
    <InfoCard title='Details'>
      <FactList
        facts={[
          ['On the invoice', supplier.legal_name],
          ['GSTIN', supplier.gstin ?? 'Not registered for GST'],
          ['Sells', sellsText(supplier.sells)],
          ['FSSAI', fssai && licenceText(fssai)],
          ['Drug licence', drug && licenceText(drug)],
          ['Contact', supplier.contact_name],
          [
            'Mobile',
            <a key='phone' href={`tel:${supplier.phone}`} className='underline underline-offset-4'>
              {phoneText(supplier.phone)}
            </a>
          ],
          ['Email', supplier.email ?? 'None: you send the orders yourself'],
          ['Address', [supplier.address, place].filter(Boolean).join(', ')],
          ['Terms', termsText(supplier)],
          ['Smallest order', smallest === null ? 'No minimum' : formatPaise(smallest)],
          ['Delivers to', supplier.cities.map(({ name }) => name).join(', ')]
        ]}
      />
    </InfoCard>
  );
}
