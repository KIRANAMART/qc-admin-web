import { automaticChecks } from '../lib/compare';
import type { VendorApplication } from '../types';
import { HintLine } from './hint-line';
import { InfoCard } from './info-card';

export function ChecksCard({ application }: { application: VendorApplication }) {
  return (
    <InfoCard title='Automatic checks'>
      <ul className='flex flex-col gap-2'>
        {automaticChecks(application).map((hint) => (
          <li key={hint.text}>
            <HintLine hint={hint} />
          </li>
        ))}
      </ul>
    </InfoCard>
  );
}
