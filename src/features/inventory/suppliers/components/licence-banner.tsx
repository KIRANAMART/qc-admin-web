import { AuthBanner } from '@/features/auth/components/auth-banner';
import { formatDate } from '@/features/vendor-applications/lib/dates';
import type { Supplier } from '../../types';
import { licenceProblems } from '../lib/supplier-text';

/** Only a warning in Release 1: the order can still be sent. */
export function LicenceBanner({
  supplier
}: {
  supplier: Pick<Supplier, 'fssai' | 'drug_licence'>;
}) {
  return licenceProblems(supplier).map(({ name, long, goods, ended, until }) => (
    <AuthBanner key={name} tone='warning'>
      <p>
        <strong>
          The {long} {ended ? 'ended' : 'ends'} on {formatDate(until)}.
        </strong>{' '}
        Ask for the new one before you order {goods}.
      </p>
    </AuthBanner>
  ));
}
