import { formatDate } from '../lib/dates';
import { addressLine } from '../lib/format';
import { BUSINESS_TYPE_LABELS, PRODUCT_LABELS } from '../lib/labels';
import type { VendorApplication } from '../types';
import { InfoList } from './info-list';
import { InfoCard } from './info-card';

const licence = (number: string | null, validUntil: string | null) =>
  [number, validUntil && `until ${formatDate(validUntil)}`].filter(Boolean).join(', ');

export function BusinessCard({
  application: { business, required_documents }
}: {
  application: VendorApplication;
}) {
  return (
    <InfoCard title='Business'>
      <InfoList
        rows={[
          ['Legal name', business.legal_name],
          ['Type', business.type && BUSINESS_TYPE_LABELS[business.type]],
          ['Sells', business.sells.map((group) => PRODUCT_LABELS[group]).join(', ')],
          ['Shop address', addressLine(business)],
          ['GSTIN', business.gstin],
          ['PAN', business.pan],
          // Only the licences this business needs.
          ...(required_documents.includes('fssai_licence')
            ? [
                ['FSSAI', licence(business.fssai_number, business.fssai_valid_until)] as [
                  string,
                  string
                ]
              ]
            : []),
          ...(required_documents.includes('drug_licence')
            ? [
                [
                  'Drug licence',
                  licence(business.drug_licence_number, business.drug_licence_valid_until)
                ] as [string, string]
              ]
            : [])
        ]}
      />
    </InfoCard>
  );
}
