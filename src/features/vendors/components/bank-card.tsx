'use client';

import { AccountNumber } from '@/features/vendor-applications/components/account-number';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { InfoList } from '@/features/vendor-applications/components/info-list';
import { useRevealBankAccount } from '../api/use-reveal-bank-account';
import type { Vendor } from '../types';

/** The account number is masked until someone who may see it presses Show (audited). */
export function BankCard({ vendor }: { vendor: Vendor }) {
  const reveal = useRevealBankAccount(vendor.id);
  const { bank_account: bank } = vendor;
  return (
    <InfoCard title='Bank account'>
      <InfoList
        rows={[
          ['Name', bank.name],
          [
            'Account',
            <AccountNumber
              key='account'
              masked={bank.account_number}
              state={{
                full: reveal.data ?? null,
                loading: reveal.isPending,
                onShow: vendor.private_masked ? undefined : () => reveal.mutate()
              }}
            />
          ],
          ['IFSC', bank.ifsc]
        ]}
      />
    </InfoCard>
  );
}
