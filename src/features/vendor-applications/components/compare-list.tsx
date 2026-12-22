import type { DocumentType, VendorApplication } from '../types';
import { compareRows } from '../lib/compare';
import { AccountNumber, type AccountNumberState } from './account-number';
import { HintLine } from './hint-line';

/** What the vendor typed, to compare with the open file. */
export function CompareList({
  application,
  type,
  accountNumber
}: {
  application: VendorApplication;
  type: DocumentType;
  accountNumber: AccountNumberState;
}) {
  return (
    <section aria-label='Compare with what the vendor typed' className='flex flex-col gap-2'>
      <h3 className='text-sm font-semibold'>Compare with what the vendor typed</h3>
      <dl className='flex flex-col gap-1.5 text-sm'>
        {compareRows(application, type).map((row) => (
          <div key={row.label} className='grid grid-cols-[7rem_minmax(0,1fr)] gap-x-2'>
            <dt className='text-muted-foreground'>{row.label}</dt>
            <dd className='flex flex-wrap justify-between gap-x-3 font-medium'>
              <span className='min-w-0 break-words'>
                {row.isAccountNumber ? (
                  <AccountNumber masked={row.value} state={accountNumber} />
                ) : (
                  (row.value ?? '-')
                )}
              </span>
              {row.hint && <HintLine hint={row.hint} className='font-normal' />}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
