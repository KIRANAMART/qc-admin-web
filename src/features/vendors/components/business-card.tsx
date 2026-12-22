import type { ReactNode } from 'react';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { InfoList } from '@/features/vendor-applications/components/info-list';
import { addressLine } from '@/features/vendor-applications/lib/format';
import { BUSINESS_TYPE_LABELS, PRODUCT_LABELS } from '@/features/vendor-applications/lib/labels';
import type { Vendor } from '../types';
import { LicenceValue } from './licence-value';

/** Checked with documents when the vendor was approved, so read only. */
export function BusinessCard({ vendor: { business } }: { vendor: Vendor }) {
  return (
    <InfoCard title='Business'>
      <InfoList
        rows={[
          ['Legal name', business.legal_name],
          ['Type', BUSINESS_TYPE_LABELS[business.type]],
          ['Sells', business.sells.map((group) => PRODUCT_LABELS[group]).join(', ')],
          ['Address', addressLine(business)],
          ['GSTIN', business.gstin],
          ['PAN', business.pan],
          ...(business.fssai_number
            ? [
                [
                  'FSSAI',
                  <LicenceValue
                    key='fssai'
                    number={business.fssai_number}
                    validUntil={business.fssai_valid_until}
                  />
                ] as [string, ReactNode]
              ]
            : []),
          ...(business.drug_licence_number
            ? [
                [
                  'Drug licence',
                  <LicenceValue
                    key='drug'
                    number={business.drug_licence_number}
                    validUntil={business.drug_licence_valid_until}
                  />
                ] as [string, ReactNode]
              ]
            : [])
        ]}
      />
    </InfoCard>
  );
}
