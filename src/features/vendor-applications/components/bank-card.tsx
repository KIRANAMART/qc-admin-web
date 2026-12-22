import type { VendorApplication } from '../types';
import { AccountNumber, type AccountNumberState } from './account-number';
import { InfoList } from './info-list';
import { InfoCard } from './info-card';

export function BankCard({
  application: { bank_account },
  accountNumber
}: {
  application: VendorApplication;
  accountNumber: AccountNumberState;
}) {
  return (
    <InfoCard title='Bank account'>
      <InfoList
        rows={[
          ['Name', bank_account.name],
          [
            'Account',
            <AccountNumber
              key='account'
              masked={bank_account.account_number}
              state={accountNumber}
            />
          ],
          ['IFSC', bank_account.ifsc]
        ]}
      />
    </InfoCard>
  );
}
